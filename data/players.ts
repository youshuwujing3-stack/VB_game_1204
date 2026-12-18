export type Rank = 'S+' | 'S' | 'S-';
export type Gender = '男' | '女';
export type Position = 'Se' | 'WS' | 'MB';
export type Zone = 'pool' | 'teamA' | 'teamB';

export type Stat = { current: number; max: number };

// スキルは「名前＋説明文」のセットを複数持てる配列形式
export type Skill = {
  name: string;        // スキル名（カード内で少し太文字で表示）
  description: string; // スキル説明文（改行を \n で表現）
};

export type Player = {
  id: string;
  name: string;
  rank: Rank;
  gender: Gender;
  height: number;
  position: Position;
  attack: Stat;
  defense: Stat;
  speed: Stat;
  jump: Stat;
  skillScore: number; // スキル総合評価点（0〜100・調整可）
  skills: Skill[];   // スキルを複数持てる配列
  image: string;     // 選手画像パス
  zone: Zone;
};

// ポジション順（WS → MB → Se）のソート用定数
export const POSITION_ORDER: Record<Position, number> = { WS: 0, MB: 1, Se: 2 };

// ランク順（S+ → S → S-）のソート用定数
export const RANK_ORDER: Record<Rank, number> = { 'S+': 0, S: 1, 'S-': 2 };

// 漢字名の50音順ソート用よみがなマップ（カタカナ名などはそのまま比較）
const PLAYER_READINGS: Record<string, string> = {
  有田沙良: 'ありたさら',
  岩田力: 'いわたりき',
  神谷大河: 'かみやたいが',
  佐藤一翔: 'さとういっと',
  白石優翔: 'しらいしゆうと',
  雀煉華: 'すずめれんか',
  青龍真一: 'せいりゅうしんいち',
  橘昂: 'たちばなあきら',
  西川蓮: 'にしかわれん',
  氷川圭: 'ひかわけい',
};

export function getPlayerReading(player: Pick<Player, 'name'>): string {
  return PLAYER_READINGS[player.name] ?? player.name;
}

export const INITIAL_PLAYERS: Omit<Player, 'zone'>[] = [
  // ── p01 ラウル ────────────────────────────
  {
    id: 'p01',
    name: 'ラウル',
    rank: 'S+',
    gender: '男',
    height: 192,
    position: 'WS',
    image: '/players/%E3%83%A9%E3%82%A6%E3%83%AB.jpg',
    attack: { current: 202, max: 202 },
    defense: { current: 96, max: 156 },
    speed: { current: 141, max: 146 },
    jump: { current: 162, max: 162 },
    skillScore: 100,
    skills: [
      {
        name: 'ビーストスパイク',
        description:
          'ワイルドバウンススキルのゲージチャージ量に比例して，ボールの威力と回転力が増加する．\n' +
          '最大ゲージでネット方向にスパイクした場合，相手選手のブロックを貫通する．\n' +
          'ただし，ブロック相手選手の攻撃力を上回る場合のみブロックを貫通可能．'
      },
      {
        name: '暗夜',
        description:
          'チームより相手チームのスコアが高いほど，ステータスが比例して増加する．'
      },
      {
        name: 'ファーストインパクト',
        description:
          '試合中に初めて最大ゲージでスパイクを行うと，ボールの威力が４０％，回転力が６０％増加する．'
      },
      {
        name: 'ロングサーブトス',
        description:
          '通常より広い範囲で，約1.2ｍまでスパイクが打てる．'
      },
      {
        name: 'ロイヤルクオリティ',
        description:
          '直接操作しない場合，選手の攻撃力が１５％減少する．\n' +
          'オート操作モードでも適用される．'
      },
      {
        name: 'ワイルドパウンス',
        description:
          'ネット方向へ移動するとゲージをチャージし，チャージ量に比例した加速を受けてジャンプできる．\n' +
          'オート操作モードでは，対空状態で自動的にゲージをチャージする．'
      }
    ]
  },

  // ── p02 西川蓮 ────────────────────────────
  {
    id: 'p02',
    name: '西川蓮',
    rank: 'S+',
    gender: '男',
    height: 188,
    position: 'WS',
    image: '/players/%E8%A5%BF%E5%B7%9D%E8%93%AE_v3.jpg',
    attack: { current: 201, max: 201 },
    defense: { current: 125, max: 185 },
    speed: { current: 125, max: 165 },
    jump: { current: 181, max: 181 },
    skillScore: 100,
    skills: [
      {
        name: '充電',
        description:
          'スパイクボタンを押して助走しながらゲージをチャージする．も一度スパイクボタンを押すとジャンプでき，ゲージに応じてジャンプ力が変化する．'
      },
      {
        name: '稲妻スパイク',
        description:
          '打点が4ｍ以上になると，雷エフェクトとともに威力と回転力が増加したスパイクを行う．この時，スパイクはフライング貫通効果を持つ．'
      },
      {
        name: 'ダブルスパイク',
        description:
          '滞空状態でスパイクを２回行える．２回目のスイングでスパイクする際，打点が4ｍ未満ならボールの威力が15％増加する．'
      },
      {
        name: '高い3段アタック',
        description:
          '３回目のタッチで攻撃せずにボールを返すと，ボールを高く上げる．'
      },
      {
        name: 'ビリビリ残像',
        description:
          'サーブトス時，ボールの残像の色が変わる．'
      },
      {
        name: 'トップスピンフェイント',
        description:
          'フェイントされたボールは回転力によって早く落下する．'
      },
      {
        name: 'スパーク',
        description:
          'スパイクする際に，打点が4ｍ未満ならボールの威力が増加する．'
      }
    ]
  },

  // ── p03 ルーカス ──────────────────────────
  {
    id: 'p03',
    name: 'ルーカス',
    rank: 'S+',
    gender: '男',
    height: 183,
    position: 'WS',
    image: '/players/%E3%83%AB%E3%83%BC%E3%82%AB%E3%82%B9.jpg',
    attack: { current: 180, max: 180 },
    defense: { current: 95, max: 160 },
    speed: { current: 150, max: 160 },
    jump: { current: 170, max: 170 },
    skillScore: 90,
    skills: [
      {
        name: 'フレア(閃光)',
        description:
          'スキルが発動されている間，すべてのステータスが増加する．しかし，スキル発動回数に応じて，解除状態でのステータスが減少する．(ステータス減少は最大12回まで重複)\n' +
          'タイムアウトおよび選手交代時にステータス減少率はリセットされる．'
      },
      {
        name: 'ヘリオス',
        description:
          '滞空状態でスパイクすると，体の重心を前方に引き寄せて素早く落下する．\n' +
          '落下速度が高いほど，ボールの威力が増加する．\n'
      },
      {
        name: '勇敢な心',
        description:
          'ビビリ状態を没入状態に変更する．'
      },
      {
        name: 'ロングサーブトス',
        description:
          '最小トス速度が増加し，長いサーブトスを上げられる．\n'
      },
      {
        name: '黒点バースト',
        description:
          'スパイク時に一定確率で黒点バーストが発動し，その際にボールの威力が13％，回転力が1増加する．'
      }
    ]
  },

  // ── p04 有田沙良 (S+) ──────────────────────
  {
    id: 'p04',
    name: '有田沙良',
    rank: 'S+',
    gender: '女',
    height: 180,
    position: 'WS',
    image: '/players/%E6%9C%89%E7%94%B0%E6%B2%99%E8%89%AF(WS).jpg',
    attack: { current: 180, max: 180 },
    defense: { current: 100, max: 155 },
    speed: { current: 145, max: 195 },
    jump: { current: 175, max: 175 },
    skillScore: 95,
    skills: [
      {
        name: '台風',
        description:
          'スキルが発動している間，攻撃力とジャンプ力が増加します．スピードが高いほど，攻撃力が大幅に上昇します．'
      },
      {
        name: '突風',
        description:
          'スパイクボタンを押すと，素早くボールの打撃地点へ移動します．\n' +
          'スパイクボタンを離した瞬間，最高打点へ素早くジャンプします．'
      },
      {
        name: '嵐の前の静けさ',
        description:
          '突風のジャンプ直後，相手が一時的にゆっくりと動きます．'
      },
      {
        name: '荒らしの風',
        description:
          '滞空状態でスパイクボタンを押すと，しばらく空中に留まります．\n' +
          'スパイクボタンを離した瞬間，スイングします．\n' +
          '台風状態でスパイクをすると，相手チームのコートに目標地点が表示されます．\n' +
          'スパイクボタンを離した瞬間に現れた最後の地点に向かってスパイクします．'
      },
      {
        name: 'テンペストラッシュ',
        description:
          '通常より広い範囲でスパイクをすることができます．'
      }
    ]
  },

  // ── p05 佐藤一翔 ──────────────────────────
  {
    id: 'p05',
    name: '佐藤一翔',
    rank: 'S',
    gender: '男',
    height: 169,
    position: 'WS',
    image: '/players/%E4%BD%90%E8%97%A4%E4%B8%80%E7%BF%94.jpg',
    attack: { current: 186, max: 186 },
    defense: { current: 110, max: 160 },
    speed: { current: 120, max: 180 },
    jump: { current: 171, max: 171 },
    skillScore: 70,
    skills: [
      {
        name: 'パワーバックアタック',
        description:
          'アタックラインの後方からスパイクした場合，ボールの威力が５.５増加する'
      },
      {
        name: '真光不輝',
        description:
          ' 特別な能力がなくても，圧倒的なフィジカルでコートを支配できる高校最高のウィングスパイカーだ．'
      },
      {
        name: '高い３段アタック',
        description:
          '３回目のタッチで攻撃せずにボールを返すと，ボールを高く上げる'
      }
    ]
  },

  // ── p06 岩田力 ────────────────────────────
  {
    id: 'p06',
    name: '岩田力',
    rank: 'S-',
    gender: '男',
    height: 192,
    position: 'WS',
    image: '/players/%E5%B2%A9%E7%94%B0%E5%8A%9B.jpg',
    attack: { current: 145, max: 145 },
    defense: { current: 150, max: 155 },
    speed: { current: 120, max: 155 },
    jump: { current: 160, max: 160 },
    skillScore: 50,
    skills: [
      {
        name: 'ブリッツスピン',
        description:
          'スパイクしたボールの垂直威力と回転力が増加し，起動が曲がる．'
      }
    ]
  },

  // ── p07 クレール ──────────────────────────
  {
    id: 'p07',
    name: 'クレール',
    rank: 'S',
    gender: '男',
    height: 193,
    position: 'MB',
    image: '/players/%E3%82%AF%E3%83%AC%E3%83%BC%E3%83%AB_v2.jpg',
    attack: { current: 158, max: 168 },
    defense: { current: 153, max: 153 },
    speed: { current: 143, max: 153 },
    jump: { current: 140, max: 170 },
    skillScore: 85,
    skills: [
      {
        name: 'オーバードライブ',
        description:
          'ラリーが終了するたびに，オーバードライブのゲージが１０％ずつチャージされる．\n' +
          'スキルが発動されている間，該当するチームの選手のステータスが増加する．\n' +
          'ゲージチャージ量が多いほど，攻撃力とジャンプ力の上昇および特性持続時間が増加する．\n' +
          'サーブ時には発動できず，サーブ中には持続時間が減少しない．'
      },
      {
        name: '完璧な二段トス',
        description:
          'ウィングスパイカーがスパイクしやすいように最適化された二段トスをネット際に上げる．'
      },
      {
        name: 'ラインショット',
        description:
          'エンドラインを狙ったスパイクを行う．'
      },
      {
        name: 'ソリットブロック',
        description:
          '操作されていない選手のブロックジャンプタイミングの正確度が向上する．'
      }
    ]
  },

  // ── p08 白石優翔 ──────────────────────────
  {
    id: 'p08',
    name: '白石優翔',
    rank: 'S',
    gender: '男',
    height: 188,
    position: 'MB',
    image: '/players/%E7%99%BD%E7%9F%B3%E5%84%AA%E7%BF%94.jpg',
    attack: { current: 142, max: 167 },
    defense: { current: 147, max: 157 },
    speed: { current: 157, max: 162 },
    jump: { current: 145, max: 165 },
    skillScore: 84,
    skills: [
      {
        name: 'ハイライト',
        description:
          'スキルが発動中，チーム選手の全ステータスが増加する．\n' +
          '攻撃力+９０，スピード+35，守備力+１００，ジャンプ力+９．'
      },
      {
        name: 'レインボー残像',
        description:
          'サーブトス時，ボールの残像の色が変わる．'
      }
    ]
  },

  // ── p09 雀煉華 ────────────────────────────
  {
    id: 'p09',
    name: '雀煉華',
    rank: 'S',
    gender: '女',
    height: 182,
    position: 'MB',
    image: '/players/%E9%9B%80%E7%85%89%E8%8F%AF.jpg',
    attack: { current: 157, max: 177 },
    defense: { current: 150, max: 155 },
    speed: { current: 150, max: 160 },
    jump: { current: 148, max: 173 },
    skillScore: 76,
    skills: [
      {
        name: '太陽の心',
        description:
          'チームの選手がビビり状態になる確率が７０％'
      },
      {
        name: 'サンシャインレシーブ',
        description:
          'レシーブ時，守備範囲が３３％，守備力が７０，スピードが１８増加する．'
      },
      {
        name: '鋭いスパイク',
        description:
          'ボールの回転力が減少し，垂直にスパイクを行う．'
      },
      {
        name: 'トップスピンフェイント',
        description:
          'フェイントされたボールは回転によってより落下する．'
      },
      {
        name: 'ソリットブロック',
        description:
          '操作されていない選手のブロックジャンプタイミングの正確度が向上する．'
      }
    ]
  },

  // ── p10 ハリ ──────────────────────────────
  {
    id: 'p10',
    name: 'ハリ',
    rank: 'S',
    gender: '女',
    height: 174,
    position: 'MB',
    image: '/players/%E3%83%8F%E3%83%AA.jpg',
    attack: { current: 123, max: 178 },
    defense: { current: 165, max: 165 },
    speed: { current: 160, max: 160 },
    jump: { current: 155, max: 165 },
    skillScore: 73,
    skills: [
      {
        name: '滅花',
        description:
          'レシーブ時，最後にボールにタッチした相手選手に印を残す．スキルを発動した時，印を持つすべての相手選手のステータスが一定時間減少する．\n'
      },
      {
        name: 'フラワーレシーブ',
        description:
          'レシーブの守備範囲が３３％増加し，守備力とスピードが増加する．'
      },
      {
        name: '軽やかな動き',
        description:
          '軽い助走からクイック攻撃を行う．'
      },
      {
        name: 'ソリットブロック',
        description:
          '操作されていない選手のブロックジャンプタイミングの正確度が向上する．'
      }
    ]
  },

  // ── p11 有田沙良 (S) ────────────────────────
  {
    id: 'p11',
    name: '有田沙良',
    rank: 'S',
    gender: '女',
    height: 180,
    position: 'Se',
    image: '/players/%E6%9C%89%E7%94%B0%E6%B2%99%E8%89%AF(S).jpg',
    attack: { current: 150, max: 180 },
    defense: { current: 150, max: 155 },
    speed: { current: 155, max: 200 },
    jump: { current: 152, max: 172 },
    skillScore: 85,
    skills: [
      {
        name: 'クリティカルトス',
        description:
          'トス時，ボールの周囲に円が表示されタイミングを示す．ボールと円が重なった瞬間にスパイクすると，ボールの威力が増加する．'
      },
      {
        name: '雪の結晶ツーアタック',
        description:
          '雪の結晶とともにボールの回転力が３５％，威力が１００％増加するスパイクを行う．'
      },
      {
        name: 'スピードスター',
        description:
          'ラリーの継続によるスピードの減少量が３０％減少する．'
      }
    ]
  },

  // ── p12 アイリス ──────────────────────────
  {
    id: 'p12',
    name: 'アイリス',
    rank: 'S',
    gender: '女',
    height: 188,
    position: 'Se',
    image: '/players/%E3%82%A2%E3%82%A4%E3%83%AA%E3%82%B9.jpg',
    attack: { current: 115, max: 170 },
    defense: { current: 165, max: 175 },
    speed: { current: 150, max: 180 },
    jump: { current: 160, max: 170 },
    skillScore: 80,
    skills: [
      {
        name: 'インペリアルオーダー',
        description:
          'スキルが発動した時，コードの上に羅針盤が３つ生成されます．\n' +
          '羅針盤はそれぞれ異なる速度で回転し，必ず相手チームのコート方向へ重なる瞬間が存在します．\n' +
          '各羅針盤による威力の増加は，それぞれ独立して適用されます．'
      },
      {
        name: '親切な独裁者',
        description:
          'オープントス時に，素早く落ちるトスを上げます．\n' +
          'ボールがウィングスパイカーの最高打点で0.7秒ゆっくりと落ちます．'
      },
      {
        name: 'コート上の羅針盤',
        description:
          'トス時にボールに回転する羅針盤が生成されます．\n' +
          '生成された羅針盤は，ウィングスパイカーの最高打点で相手チームにコートを目指します．\n' +
          '羅針盤が指す方向とスパイクの角度が近いほど，正確度が増加します．\n' +
          '正確度の応じてボールの威力と回転力が増減します．\n' +
          ' 正確度がPERFECTのスパイクをするほど，試合の間，羅針盤の回転速度が速くなります．'
      }
    ]
  },

  // ── p13 エリオ ────────────────────────────
  {
    id: 'p13',
    name: 'エリオ',
    rank: 'S',
    gender: '男',
    height: 182,
    position: 'Se',
    image: '/players/%E3%82%A8%E3%83%AA%E3%82%AA.jpg',
    attack: { current: 120, max: 165 },
    defense: { current: 165, max: 165 },
    speed: { current: 165, max: 165 },
    jump: { current: 135, max: 155 },
    skillScore: 85,
    skills: [
      {
        name: 'アビストス(深淵のトス)',
        description:
          '該当選手が上げたトスをより垂直に近い角度でスパイクするほど，ボールの威力が増加する．'
      },
      {
        name: 'ハイブリットフローターサーブ',
        description:
          'スパイクサーブの構えから不意にフローターサーブを行う．\n' +
          'そのサーブを守備力１５０未満の選手がフライングで受けると，ボールが遠くへ飛ぶ．'
      }
    ]
  },

  // ── p14 氷川圭 ────────────────────────────
  {
    id: 'p14',
    name: '氷川圭',
    rank: 'S',
    gender: '男',
    height: 190,
    position: 'Se',
    image: '/players/%E6%B0%B7%E5%B7%9D%E5%9C%AD.jpg',
    attack: { current: 154, max: 179 },
    defense: { current: 140, max: 155 },
    speed: { current: 150, max: 165 },
    jump: { current: 145, max: 165 },
    skillScore: 70,
    skills: [
      {
        name: '不意打ち',
        description:
          'スキリを発動している間，トスの代わりにツーアタックを試みる．\n' +
          'この間のスパイクは威力が３０％増加し，ブロックに防がれない．'
      },
      {
        name: 'サーブルーティンA',
        description:
          'サーブを打つ前，特別なサーブルーティンを実行する．'
      }
    ]
  },

  // ── p15 青龍真一 ──────────────────────────
  {
    id: 'p15',
    name: '青龍真一',
    rank: 'S+',
    gender: '男',
    height: 191,
    position: 'WS',
    image: '/players/%E9%9D%92%E9%BE%8D%E7%9C%9F%E4%B8%80_v3.jpg',
    attack: { current: 202, max: 202 },
    defense: { current: 120, max: 170 },
    speed: { current: 125, max: 165 },
    jump: { current: 177, max: 177 },
    skillScore: 93,
    skills: [
      {
        name: '青龍',
        description:
          '地面にいる間はゲージをチャージする．滞空状態でスパイクボタンをホールドするとゲージを消耗して気を溜められる．\n' +
          '気を溜めるほど，ボールの威力と回転力が増加する．最大の気でスパイクするとフライング貫通効果を得る．\n' +
          'ただし上限の超えて気を溜めるとボールを遠く飛ばしてしまう．'
      },
      {
        name: 'トップスピンフェイント',
        description:
          'フェイントされたボール派回転力によって速く落下する．'
      }
    ]
  },

  // 12月2日　追加(追加したという指示はAIに指示していない)
  //追加選手の画像が適切ではない，AIに指示をする
  // // ── p16 有田沙良 ──────────────────────────
  // {
  //   id: 'p16',
  //   name: '有田沙良',
  //   rank: 'S+',
  //   gender: '女',
  //   height: 180,
  //   position: 'WS',
  //   image: '/players/%E9%9D%92%E9%BE%8D%E7%9C%9F%E4%B8%80.jpg',
  //   attack: { current: 180, max: 180 },
  //   defense: { current: 100, max: 155 },
  //   speed: { current: 145, max: 195 },
  //   jump: { current: 175, max: 175 },
  //   skills: [
  //     {
  //       name: '台風',
  //       description:
  //         'スキルが発動している間，攻撃力とジャンプ力が増加します．\n' +
  //         'スピードが高いほど，攻撃力が大幅に上昇する．'
  //     },
  //     {
  //       name: '突風',
  //       description:
  //         'スパイクボタンを押すと，素早くボールの打撃地点へ移動します．\n' +
  //         'スパイクボタンを離した瞬間に，最高打点へ素早くジャンプします．'
  //     },
  //     {
  //       name: '刃の風',
  //       description:
  //         '対抗状態でスパイクボタンを押すと，しばらく空中に留まります．\n' +
  //         'スパイクボタンを離した瞬間，スイングします．\n' +
  //         '台風状態でスパイクすると，相手チームのコートに目標地点が表示されます．\n' +
  //         'スパイクボタンを離した瞬間に現れた最後の地点に向かってスパイクします．'
  //     },
  //     {
  //       name: 'テンペストラッシュ',
  //       description:
  //         '通常よりも広い範囲でスパイクすることができます'
  //     },
  //     {
  //       name: '嵐の前の静けさ',
  //       description:
  //         '突風のジャンプ直後，相手が一時的にゆっくりと動きます．'
  //     },
  //   ]
  // },

  // ── p17 神谷大河 ──────────────────────────
  {
    id: 'p17',
    name: '神谷大河',
    rank: 'S+',
    gender: '男',
    height: 194,
    position: 'MB',
    image: '/players/%E7%A5%9E%E8%B0%B7%E5%A4%A7%E6%B2%B3.jpg',
    attack: { current: 190, max: 190 },
    defense: { current: 120, max: 165 },
    speed: { current: 125, max: 165 },
    jump: { current: 160, max: 160 },
    skillScore: 90,
    skills: [
      {
        name: '威圧',
        description:
          'ボールにタッチするたびにスタックが１つずつ蓄積する．\n' +
          'スタックが最大になるとスキルが自動で発動する．\n' +
          'スキルの発動中は攻撃力が10，スピードが10増加する．また，自分より攻撃力が低い相手選手の攻撃をブロックすると，必ずキルブロックが発動する．'
      },
      {
        name: 'メタルブラッド',
        description:
          '低い重力でジャンプし，空中にいる間エネルギーをチャージする．\n' +
          'スパイク時，エネルギーチャージ数に応じてボールの威力が増加する．\n' +
          'クイック攻撃ではないボールには威力増加効果が30%のみ適用される．'
      },
      {
        name: '百錬鋼',
        description:
          'ラリー中にクイック攻撃を行うたびに(最大4回)，ジャンプ力と攻撃力が増加する．\n' +
          'ラリーが終了時にリセットされる．'
      },
      {
        name: 'リードブロック',
        description:
          '非操作中の選手がブロックする際，セッターのトスを見てブロックジャンプを行う．'
      },
      {
        name: '鉄戟',
        description:
          '自チームに編成された地震以外のS+選手1人につき，攻撃力が10，ジャンプ力が3減少する．'
      },
    ]
  },
  // ── p18 イザベル ──────────────────────────
  {
    id: 'p18',
    name: 'イザベル',
    rank: 'S',
    gender: '女',
    height: 173,
    position: 'WS',
    image: '/players/%E3%82%A4%E3%82%B6%E3%83%99%E3%83%AB.jpg',
    attack: { current: 130, max: 130 },
    defense: { current: 185, max: 200 },
    speed: { current: 140, max: 155 },
    jump: { current: 130, max: 130 },
    skillScore: 88,
    skills: [
      {
        name: 'パリィ',
        description:
          '相手選手がスパイクしたボールをレシーブすると，ボールの威力に比例してゲージをチャージする．\n' +
          'ゲージがチャージされるほど攻撃力とジャンプ力が増加する．\n' +
          'スパイク後，チャージされたゲージは０になる．'
      },
      {
        name: 'サーブルーティンA',
        description:
          'サーブを打つ前に，特別なサーブルーティーンを実行する．'
      },
      {
        name: '加護',
        description:
          '相手チームのコートから飛んできたボールを最初にレシーブした時，チームのスタミナを20回復する．\n' +
          '[エリートルール]自身の個人スタミナムを回復'
      },
    ]
  },

  // ── p19 オアシス ──────────────────────────
  {
    id: 'p19',
    name: 'オアシス',
    rank: 'S',
    gender: '男',
    height: 183,
    position: 'WS',
    image: '/players/%E3%82%AA%E3%82%A2%E3%82%B7%E3%82%B9.jpg',
    attack: { current: 155, max: 155 },
    defense: { current: 120, max: 155 },
    speed: { current: 155, max: 155 },
    jump: { current: 155, max: 155 },
    skillScore: 74,
    skills: [
      {
        name: '日の出',
        description:
          '真昼になるまで，相手チームが3得点することに攻撃力，スピード．ジャンプ力が増加する．\n' +
          'ステータスが増加するのは15点に到達する前まで．'
      },
      {
        name: '日没',
        description:
          '日没(21点)から，攻撃力は75，スピードは80，ジャンプ力は56.36に固定される．'
      },
      {
        name: '真昼',
        description:
          '真昼(15点)から日没まで，攻撃力は262.5，スピードは175，ジャンプ力は198.18に固定される．'
      },
      {
        name: '隙を狙ったフェイント',
        description:
          '相手チームのスタミナムが20以下のとき，66.7%の書き率でフェイントを行う．'
      },
    ]
  },

  // ── p20 ジェニー ──────────────────────────
  {
    id: 'p20',
    name: 'ジェニー',
    rank: 'S',
    gender: '女',
    height: 172,
    position: 'WS',
    image: '/players/%E3%82%B8%E3%82%A7%E3%83%8B%E3%83%BC.jpg',
    attack: { current: 152, max: 152 },
    defense: { current: 150, max: 165 },
    speed: { current: 146, max: 161 },
    jump: { current: 146, max: 146 },
    skillScore: 72,
    skills: [
      {
        name: 'イカロスの翼',
        description:
          'スパイク時に自身の最高打点を更新すると，一時的にボールの威力が増加する．\n' +
          '攻撃力とジャンプ力は記録した最高打点に応じて上昇する．'
      },
      {
        name: 'バーン・ザ・シップ',
        description:
          '滞空状態でフェイントをすると，代わりに垂直スパイクを行う．'
      },
      {
        name: '充電',
        description:
          'スパイクボタンを押して助走しながらゲージをチャージする．\n' +
          'もう一度スパイクボタンを押すとジャンプでき，ゲージに応じてジャンプ力が変化する．'
      },
    ]
  },

  // ── p21 デイブ ──────────────────────────
  {
    id: 'p21',
    name: 'デイブ',
    rank: 'S',
    gender: '男',
    height: 198,
    position: 'WS',
    image: '/players/%E3%83%87%E3%82%A4%E3%83%96.jpg',
    attack: { current: 165, max: 165 },
    defense: { current: 145, max: 170 },
    speed: { current: 135, max: 165 },
    jump: { current: 162, max: 162 },
    skillScore: 60,
    skills: [
      {
        name: 'ウォーミングアップ',
        description:
          '移動しない場合，腕立てを行う．\n' +
          '腕立てを行うほど，ステータスと身長が増加する．\n' +
          '(最大腕立て300回まで重複)'
      },
      {
        name: 'パワーバックアタック',
        description:
          'アタックラインの後方からスパイクした場合，ボールの威力が5.5増加する．'
      },
    ]
  },

  // ── p22 リシア ──────────────────────────
  {
    id: 'p22',
    name: 'リシア',
    rank: 'S',
    gender: '女',
    height: 158,
    position: 'Se',
    image: '/players/%E3%83%AA%E3%82%B7%E3%82%A2.jpg',
    attack: { current: 100, max: 100 },
    defense: { current: 179, max: 179 },
    speed: { current: 179, max: 179 },
    jump: { current: 135, max: 135 },
    skillScore: 73,
    skills: [
      {
        name: 'スカイサーブ',
        description:
          '一定の確率で高く打ち上げる強力なサーブを行う．\n' +
          'スカイサーブをレシーブした相手選手は，そのラリーの間ずっとビビり状態になる．\n' +
          '連続でスカイサーブを成功させるほど成功率は低下する．'
      },
      {
        name: 'サンシャイン',
        description:
          '試合中に初めて選手交代で投入された場合，チームに選手は没頭状態になる．'
      },
      {
        name: '優れた集中力',
        description:
          '相手選手がサービスエーズを決めるたびに，チームの最大スタミナが永続的に10ずつ増加する．'
      },
    ]
  },

  // ── p23 ゼロ ──────────────────────────
  {
    id: 'p23',
    name: 'ゼロ',
    rank: 'S',
    gender: '男',
    height: 180,
    position: 'Se',
    image: '/players/%E3%82%BC%E3%83%AD.jpg',
    attack: { current: 102, max: 162 },
    defense: { current: 162, max: 167 },
    speed: { current: 167, max: 167 },
    jump: { current: 160, max: 160 },
    skillScore: 74,
    skills: [
      {
        name: 'スポットライトトス',
        description:
          'スキル発動時，ウィングスパイカーに低くゆっくり落ちるトスを上げる．\n' +
          'そのトスは頂点に近づくと光り，それ以前はスパイクできない．\n' +
          'そのトスをスパイクすると，ボールの威力が35%，回転力が2.5%増加する．\n' +
          'すおあ行くできなかった場合，ウィングスパイカーはビビリ状態になる．'
      },
    ]
  },

  // 12月7日　追加(追加したという指示はAIに指示していない)
  //追加選手の画像が適切ではない，AIに指示をする
  // ── p24 マイク ──────────────────────────
  {
    id: 'p24',
    name: 'マイク',
    rank: 'S',
    gender: '男',
    height: 200,
    position: 'MB',
    image: '/players/%E3%83%9E%E3%82%A4%E3%82%AF.jpg',
    attack: { current: 168, max: 168 },
    defense: { current: 145, max: 160 },
    speed: { current: 120, max: 165 },
    jump: { current: 160, max: 160 },
    skillScore: 60,
    skills: [
      {
        name: 'タイヤ',
        description:
          'タイヤを体に巻いている間，スピードとジャンプ力が減少する．\n' +
          'レシーブするとタイヤのゲージがチャージされ，味方チームのスタミナが10回復する．\n' +
          'ゲージが最大まで溜まるとタイヤが切れ，攻撃力，ジャンプ力，スピードが増加する．\n' +
          '「エリートルール」自身の個人スタミナを回復'
      },
      {
        name: 'パワーバックアタック',
        description:
          'アタックラインの後方からスパイクした場合，ボールの威力が5.5増加する．'
      },
    ]
  },

  // ── p25 橘昂 ──────────────────────────
  {
    id: 'p25',
    name: '橘昂',
    rank: 'S',
    gender: '男',
    height: 194,
    position: 'MB',
    image: '/players/%E6%A9%98%E6%98%82.jpg',
    attack: { current: 164, max: 174 },
    defense: { current: 153, max: 163 },
    speed: { current: 128, max: 163 },
    jump: { current: 158, max: 168 },
    skillScore: 70,
    skills: [
      {
        name: '絶対防御',
        description:
          'スキルが発動中，ブロックに触れた攻撃に対して常にキルブロックを発動する．'
      },
      {
        name: 'ソリットブロック',
        description:
          '操作されていない選手のブロクジャンプタイミングの正確度が向上する．'
      },
      {
        name: 'パワーバックアタック',
        description:
          'アタックラインの後方からスパイクした場合，ボールの威力が5.5増加する．'
      },
      {
        name: '素早い準備',
        description:
          'ブロックの準備速度が70%増加する．'
      },
      {
        name: '迅速な準備',
        description:
          '得点および失点時に回復するスタミの量が25%増加する．'
      },
    ]
  },

  // 12月9日以降の選手更新
  // ── p26  ──────────────────────────

];
