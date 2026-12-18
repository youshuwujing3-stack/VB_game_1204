/*
 * マイクロサーボ（SG90・180°）単体テスト用スケッチ
 * Wi-Fi につなぐ前に、配線と 0° → 90° → 180° の動きを確認できます。
 *
 * 【配線】
 *   赤（+5V）   → 5V
 *   茶/黒（GND）→ GND
 *   橙/黄（信号）→ D9
 */

#include <Servo.h>

Servo needle;

void setup() {
  Serial.begin(115200);
  needle.attach(9);
  Serial.println("サーボテスト開始: 90° → 0° → 180° を繰り返します");
}

void loop() {
  Serial.println("90度（互角・中央）");
  needle.write(90);
  delay(1500);

  Serial.println("0度（TEAM B 100%）");
  needle.write(0);
  delay(1500);

  Serial.println("180度（TEAM A 100%）");
  needle.write(180);
  delay(1500);
}
