/*
 * THE SPIKE × Arduino「リアル戦力メーター」（APモード版）
 * 対象ボード: Arduino UNO R4 WiFi
 *
 * 【仕組み】
 *   Arduino 自身が Wi-Fi（SSID: THE_SPIKE_METER）を飛ばします。
 *   Mac をこの Wi-Fi につなぐだけで、IP設定やルータ不要で即座に通信できます！
 *   Arduino のIPアドレスは常に 192.168.4.1 で固定です。
 *
 * 【配線（ジャンパー線3本）】
 *   SG90 赤（+5V）   → Arduino 5V
 *   SG90 茶（GND）   → Arduino GND
 *   SG90 黄（信号）  → Arduino D9
 */

#include <WiFiS3.h>
#include <Servo.h>
#include <Arduino_LED_Matrix.h>

// ============================================================
// Arduino が飛ばす Wi-Fi の名前とパスワード（8文字以上）
// ============================================================
const char* AP_SSID = "THE_SPIKE_METER";
const char* AP_PASS = "12345678";
// ============================================================

// 針の左右が逆だった場合は true に変更してください
const bool REVERSE_SERVO = false;

// 90°（50%）のときに針が真上から少しズレる場合の微調整（-45 〜 +45 度で調整）
// シリアルモニタ（115200）で「+」「-」または数値（例: -8, 10）を送るとリアルタイムに調整でき、
// ぴったり真上になった数値をここに書き込んで再書き込みすれば固定されます。
const int SERVO_OFFSET = 0;

const int SERVO_PIN = 9;

WiFiServer server(80);
Servo needle;
ArduinoLEDMatrix matrix;

int servoOffset  = SERVO_OFFSET;
int lastLogicalAngle = 90;
int currentAngle = 90;
uint8_t frame[8][12];

// ------------------------------------------------------------
// LEDマトリクス描画：勝率バー（active == true）
// ------------------------------------------------------------
void drawWinRateBar(int rateA) {
  int cols = (rateA * 12 + 50) / 100; // 0〜12列（四捨五入）
  if (cols < 0) cols = 0;
  if (cols > 12) cols = 12;

  for (int y = 0; y < 8; y++) {
    for (int x = 0; x < 12; x++) {
      if (y == 0 || y == 7) {
        frame[y][x] = (x == 5 || x == 6) ? 1 : 0; // 中央目盛り
      } else {
        frame[y][x] = (x < cols) ? 1 : 0;
      }
    }
  }
  matrix.renderBitmap(frame, 8, 12);
}

// ------------------------------------------------------------
// LEDマトリクス描画：待機表示（両チーム0人）
// ------------------------------------------------------------
void drawStandby() {
  for (int y = 0; y < 8; y++) {
    for (int x = 0; x < 12; x++) {
      frame[y][x] = ((x == 5 || x == 6) && y >= 2 && y <= 5) ? 1 : 0;
    }
  }
  matrix.renderBitmap(frame, 8, 12);
}

// ------------------------------------------------------------
// クエリパラメータから整数を取り出す（例: angle=106）
// ------------------------------------------------------------
bool getQueryInt(const String& reqLine, const char* key, int& outValue) {
  String pattern = String(key) + "=";
  int idx = reqLine.indexOf(pattern);
  if (idx < 0) return false;
  idx += pattern.length();
  int end = idx;
  while (end < (int)reqLine.length() && (isDigit(reqLine[end]) || reqLine[end] == '-')) {
    end++;
  }
  if (end == idx) return false;
  outValue = reqLine.substring(idx, end).toInt();
  return true;
}

// ------------------------------------------------------------
// サーボを滑らかに目標角度へ動かす（震え防止）
// ------------------------------------------------------------
void moveServoSmooth(int nextAngle, bool forceMove = false) {
  nextAngle = constrain(nextAngle, 0, 180);
  lastLogicalAngle = nextAngle;
  int physicalTarget = REVERSE_SERVO ? (180 - nextAngle) : nextAngle;
  physicalTarget = constrain(physicalTarget + servoOffset, 0, 180);

  if (!forceMove && abs(physicalTarget - currentAngle) < 2) {
    return;
  }

  int step = (physicalTarget > currentAngle) ? 2 : -2;
  while (abs(physicalTarget - currentAngle) > 2) {
    currentAngle += step;
    needle.write(currentAngle);
    delay(15);
  }
  currentAngle = physicalTarget;
  needle.write(currentAngle);
}

// ------------------------------------------------------------
// シリアルモニタからリアルタイムにオフセット微調整（+ / - / 数値）
// ------------------------------------------------------------
void handleSerialCalibration() {
  if (!Serial.available()) return;
  String line = Serial.readStringUntil('\n');
  line.trim();
  if (line.length() == 0) return;

  if (line == "+") {
    servoOffset = constrain(servoOffset + 2, -45, 45);
  } else if (line == "-") {
    servoOffset = constrain(servoOffset - 2, -45, 45);
  } else if (line == "++") {
    servoOffset = constrain(servoOffset + 5, -45, 45);
  } else if (line == "--") {
    servoOffset = constrain(servoOffset - 5, -45, 45);
  } else {
    servoOffset = constrain(line.toInt(), -45, 45);
  }

  moveServoSmooth(lastLogicalAngle, true);
  Serial.print("調整中 -> SERVO_OFFSET = ");
  Serial.print(servoOffset);
  Serial.print("（実角度=");
  Serial.print(currentAngle);
  Serial.println("°） ※良ければコードの SERVO_OFFSET にこの数字を記入");
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("=== THE SPIKE リアル戦力メーター（APモード）起動 ===");

  matrix.begin();
  drawStandby();

  needle.attach(SERVO_PIN);
  currentAngle = constrain(90 + SERVO_OFFSET, 0, 180);
  needle.write(currentAngle);

  // Arduino の IP を 192.168.4.1 に固定してアクセスポイントを開始
  WiFi.config(IPAddress(192, 168, 4, 1));
  Serial.print("Wi-Fiアクセスポイント作成中: ");
  Serial.println(AP_SSID);

  int status = WiFi.beginAP(AP_SSID, AP_PASS);
  if (status != WL_AP_LISTENING) {
    Serial.println("AP作成に失敗しました。ボードを再起動してください。");
    while (true) {
      delay(1000);
    }
  }

  delay(1000);
  server.begin();
  Serial.println("AP起動完了！MacのWi-Fiを以下に繋いでください:");
  Serial.print("  SSID: ");
  Serial.println(AP_SSID);
  Serial.print("  PASS: ");
  Serial.println(AP_PASS);
  Serial.print("  Arduino IP: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  handleSerialCalibration();

  WiFiClient client = server.available();
  if (!client) return;

  String requestLine = "";
  unsigned long timeout = millis();
  while (client.connected() && millis() - timeout < 1000) {
    if (client.available()) {
      char c = client.read();
      if (c == '\n') break;
      if (c != '\r') requestLine += c;
    }
  }

  // 残りのHTTPヘッダを読み飛ばす
  while (client.available()) {
    client.read();
  }

  int angle = 90;
  int rateA = 50;
  int active = 0;

  if (requestLine.indexOf("GET /meter") >= 0) {
    getQueryInt(requestLine, "angle", angle);
    getQueryInt(requestLine, "rateA", rateA);
    getQueryInt(requestLine, "active", active);

    Serial.print("受信 -> angle=");
    Serial.print(angle);
    Serial.print(" deg, rateA=");
    Serial.print(rateA);
    Serial.print("%, active=");
    Serial.println(active);

    // HTTPレスポンスを先に返してからサーボを動かす（応答を高速化）
    client.println("HTTP/1.1 200 OK");
    client.println("Content-Type: application/json");
    client.println("Connection: close");
    client.println();
    client.println("{\"ok\":true}");
    client.stop();

    moveServoSmooth(active ? angle : 90);
    if (active) {
      drawWinRateBar(rateA);
    } else {
      drawStandby();
    }
    return;
  }

  // その他のアクセス（疎通確認用）
  client.println("HTTP/1.1 200 OK");
  client.println("Content-Type: text/plain");
  client.println("Connection: close");
  client.println();
  client.println("THE SPIKE METER READY");
  client.stop();
}
