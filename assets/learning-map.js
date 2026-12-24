'use strict';
// 學習地圖的共用章節資料：四主線十九章、先備關係、學習層次、別名與探究活動。
// 由 atlas.js（路線圖與星圖）使用。

const learningBranches = [
  [
    '力學',
    '#8ee0c0',
    [
      [
        '1.1',
        '運動學',
        '運動學 天文',
        [
          ['運動圖表與參考系', 'acceleration pursuit river relative-motion incline-shadow ticker-tape'],
          [
            '拋體運動',
            'projectile stairs inclined-projectile vertical airplane-drop safe-parabola shoot-monkey optimal-projectile'
          ],
          ['天體運動與觀察', 'celestial-sphere sun-earth moon-earth sun-earth-moon'],
          ['測量與不確定度', 'measurement-uncertainty dimensional-analysis powers-of-ten vernier-micrometer']
        ]
      ],
      [
        '1.2',
        '動力學',
        '牛頓定律 動力學 圓周與轉動 振動 萬有引力',
        [
          [
            '受力與摩擦',
            'drag friction incline elevator bicycle-friction conveyor-friction atwood table-pulley moving-atwood recoiling-wedge noninertial inertia-first-law force-acceleration'
          ],
          [
            '動量與碰撞',
            'collision collision-2d ballistic-pendulum projectile-explosion center-of-mass ball-rod rough-bounce rocket ring-ball person-boat impulse-ft'
          ],
          [
            '圓周與轉動',
            'circular banked conical torque rolling angular-momentum massive-pulley belt-wheels bike-turn half-circle pulled-spool hole-table centripetal-stopper'
          ],
          ['萬有引力與軌道', 'orbit binary-stars intercontinental projectile-cone gravitation-g'],
          [
            '振動與共振',
            'spring damped driven pendulum pendulum-angle-comparison shm-projection massive-spring floating-block-shm resonance-bank coupled-oscillators bungee'
          ],
          ['彈簧與接觸力', 'wall-spring-pair spring-wire-cut falling-spring vertical-spring-pair spring-atwood']
        ]
      ],
      [
        '1.3',
        '靜力學',
        '靜力學',
        [
          ['平衡與力矩', 'lever block-stack slip-or-tip self-pull force-table'],
          ['靜水壓與浮力', 'hydrostatic-buoyancy']
        ]
      ],
      [
        '1.4',
        '能量',
        '能量與動量',
        [
          [
            '作功與能量守恆',
            'work energy-track vertical-circle vertical-spring joule-experiment power-hoist energy-forms'
          ]
        ]
      ],
      [
        '1.5',
        '熱力學',
        '熱學',
        [
          ['氣體狀態與熱過程', 'ideal-gas pv-path adiabatic-pistons gas-laws'],
          ['微觀熱運動', 'thermal-lattice maxwell-distribution equipartition'],
          ['熱機循環與效率', 'carnot-engine']
        ]
      ]
    ]
  ],
  [
    '波動與光學',
    '#9acaff',
    [
      [
        '2.1',
        '波動的性質',
        '波動 聲音',
        [
          ['波形與傳播', 'basic-waves wave-function string-interface string-wave-energy wave-polarization ripple-tank'],
          [
            '疊加與駐波',
            'standing-waves longitudinal-tube two-source-interference resonance-column beats melde-string'
          ],
          [
            '聲音與頻譜',
            'doppler echo sound-speed vacuum-bell sound-elements violin-fourier fourier-square tuning-fork-resonance'
          ]
        ]
      ],
      [
        '2.2',
        '幾何光學',
        '幾何光學',
        [
          ['反射與面鏡', 'plane-mirror shared-mirror double-mirror conic-mirror'],
          [
            '折射與色散',
            'refraction-cart layered-refraction straw-cup apparent-depth sphere-lens rainbow prism-dispersion optical-fiber'
          ],
          [
            '成像與光學儀器',
            'image-drawing half-lens eye-lens dancing-image optical-parallax optical-instruments dolly-zoom'
          ]
        ]
      ],
      [
        '2.3',
        '物理光學',
        '波動光學',
        [
          [
            '干涉與繞射',
            'double-slit aperture-pattern optical-grating diffraction-amplitudes thin-film newton-rings michelson'
          ],
          ['偏振與色彩', 'fresnel rgb-lights optical-polarizers waveplate microwave-bench']
        ]
      ]
    ]
  ],
  [
    '電與磁',
    '#ffc183',
    [
      [
        '3.1',
        '靜電學',
        '電磁學',
        [
          ['電荷、電場與電位', 'two-charges charge-landscape equipotential-mapping'],
          ['電位能與作功', 'uniform-field-work dipole-torque'],
          ['感應、接地與導體', 'electroscope conductor-spheres'],
          ['通量與高斯定律', 'gauss-surface'],
          ['電容與介電質', 'parallel-capacitor'],
          ['電場中的帶電粒子', 'cathode-ray']
        ]
      ],
      [
        '3.2',
        '電流磁效應',
        '',
        [
          ['磁鐵與磁力線', 'magnet-field-lines'],
          ['通電導線與磁場', 'wire-magnetic-field'],
          ['磁力與帶電粒子', 'charged-particle'],
          ['載流導線受磁力', 'current-balance']
        ]
      ],
      [
        '3.3',
        '電磁感應',
        '',
        [
          ['磁通量與楞次定律', 'magnetic-induction'],
          ['渦電流與磁阻尼', 'eddy-current'],
          ['發電與變壓', 'generator-transformer'],
          ['電磁波的傳播', 'em-wave']
        ]
      ],
      [
        '3.4',
        '電路學',
        '',
        [
          ['串並聯與 RC 暫態', 'circuit-rc wheatstone-bridge kirchhoff-loops meter-conversion'],
          ['交流與 RLC 共振', 'rlc-resonance'],
          ['電動勢與電功率', 'ohm-multimeter emf-power joule-heating internal-resistance']
        ]
      ]
    ]
  ],
  [
    '近代物理',
    '#d4b9ff',
    [
      ['4.1', '黑體輻射', '', [['溫度與熱輻射光譜', 'blackbody-radiation']]],
      ['4.2', '光電效應', '近代物理', [['光子、逸出功與遏止電壓', 'photoelectric']]],
      [
        '4.3',
        '物質波',
        '',
        [
          ['德布羅意波與電子繞射', 'matter-wave'],
          ['X 射線與晶體繞射', 'xray-bragg']
        ]
      ],
      [
        '4.4',
        '原子模型的發展和波爾氫原子模型與能階',
        '',
        [
          ['散射與原子模型', 'rutherford-scattering'],
          ['電荷量子化', 'millikan-oil-drop'],
          ['氫原子能階與譜線', 'hydrogen-spectrum']
        ]
      ],
      ['4.5', '量子力學、波函數、軌域', '', [['機率密度、定態與軌域', 'quantum-well hydrogen-orbitals']]],
      ['4.6', '半導體物理', '', [['能帶、載子與 PN 接面', 'pn-junction']]],
      [
        '4.7',
        '核物理',
        '',
        [
          ['核種與半衰期', 'radioactive-decay'],
          ['結合能與反應能量', 'nuclear-binding fundamental-forces']
        ]
      ]
    ]
  ]
];

// Chapter-to-chapter routes only display while inspecting a chapter.
const prerequisites = {
  1.2: ['1.1'],
  1.3: ['1.2'],
  1.4: ['1.2'],
  1.5: ['1.4'],
  2.1: ['1.2'],
  2.3: ['2.1'],
  3.2: ['1.2', '3.4'],
  3.3: ['3.2', '3.4'],
  4.1: ['1.5', '2.3'],
  4.2: ['3.1', '3.4'],
  4.3: ['2.1', '2.3'],
  4.4: ['3.1', '4.3'],
  4.5: ['4.3'],
  4.6: ['4.4', '4.5', '3.4']
};

// These are entry points for each chapter, not labels for every experiment it contains.
const learningFocus = {
  1.1: ['高中深化', '從等加速與拋體讀取位置、速度及加速度。'],
  1.2: ['高中入門', '先辨認合力與加速度，再比較摩擦、碰撞和轉動。'],
  1.3: ['高中深化', '用力矩與受力平衡解釋槓桿與堆疊。'],
  1.4: ['高中入門', '比較動能與位能，留意外力作功與能量耗散。'],
  1.5: ['高中深化', '先讀理想氣體狀態與溫度，熱機循環適合大一延伸。'],
  2.1: ['高中入門', '從波速、波長與頻率開始，再操作疊加與駐波。'],
  2.2: ['高中入門', '從反射與折射開始，薄透鏡成像為高中深化。'],
  2.3: ['高中入門', '先觀察亮暗紋，再以相位差解釋干涉與繞射。'],
  3.1: ['高中入門', '先建立電荷與電場概念，高斯面與介電質適合大一延伸。'],
  3.2: ['高中深化', '先看直導線磁場，再比較帶電粒子受力與軌跡。'],
  3.3: ['高中入門', '先觀察磁通變化引發感應，再用楞次定律解釋方向。'],
  3.4: ['高中深化', '先讀簡單串並聯電路，RC 暫態與 RLC 為大一延伸。'],
  4.1: ['高中深化', '比較溫度與光譜分布。公式的定量積分適合大一延伸。'],
  4.2: ['高中入門', '分開調整光頻率與強度，觀察動能和電流。'],
  4.3: ['高中入門', '先觀察電子雙縫落點，德布羅意波長的定量關係為高中深化。'],
  4.4: ['高中深化', '用氫原子譜線連結能階差與光子能量。'],
  4.5: ['進階', '從定態機率分布進入方井疊加與氫原子軌域。'],
  4.6: ['進階', '先確認電位差與載子，再比較 PN 接面偏壓。'],
  4.7: ['高中深化', '以多次放射性衰變取樣區分單次結果與統計期望。']
};
const aliases = {
  'ripple-tank': '水波槽 漣波槽 ripple 反射 折射 繞射 單狹縫 惠更斯 次波 包絡 淺水 司乃耳 色散 波前',
  beats: '拍頻 拍 beats 音叉 疊加 包絡 和差化積 示波器 調音 頻率差',
  'melde-string': 'Melde 弦振動 駐波 張力 砝碼 滑輪 振動器 共振 波節 腹 線密度 弦波',
  'tuning-fork-resonance': '共鳴 共鳴箱 音叉 耦合振子 能量交換 失諧 共振 resonance 弱耦合',
  'wheatstone-bridge': '惠司同 惠斯登 Wheatstone 電橋 滑線電橋 米尺電橋 檢流計 零點法 未知電阻 戴維寧',
  'kirchhoff-loops': '克希荷夫 Kirchhoff 節點定則 迴路定則 多迴路 網目分析 支路電流 電池充電 KCL KVL',
  'joule-heating': '焦耳定律 電流熱效應 量熱器 熱功當量 比熱 牛頓冷卻 I²R 電熱',
  'meter-conversion': '電表改裝 檢流計 分流電阻 倍增電阻 安培計 伏特計 量程 負載誤差 電表內阻 shunt multiplier',
  'microwave-bench': '微波 金屬柵 偏振板 馬呂斯定律 反射定律 司乃耳 折射率 駐波 節點 波長 頻率 電磁波 橫波',
  'ohm-multimeter': '歐姆定律 三用電表 安培計 伏特計 分壓 限流 可變電阻 小燈泡 非歐姆 I-V圖 內阻 短路 量程',
  'internal-resistance': '內電阻 電動勢 V-I圖 端電壓 最小平方法 線性擬合 電表接法 系統誤差 滑線變阻器',
  'vernier-micrometer': '游標尺 游標卡尺 螺旋測微器 分厘卡 千分尺 讀數 精度 零點誤差 有效數字 估讀 主尺 套筒 量具 測量',
  'ticker-tape': '打點計時器 紙帶 計數點 平均速度 瞬時速度 等加速度 v-t圖 x-t圖 逐差法 aT² 滑車 懸掛重物',
  'force-table': '力桌 力的合成 平衡力 向量和 平行四邊形法 首尾相接 餘弦定理 正弦定理 拉密定理 共點力平衡 砝碼 滑輪',
  'powers-of-ten': '尺度 數量級 10的次方 科學記號 原子 原子核 質子 光年 天文單位 可觀測宇宙 powers of ten',
  'fundamental-forces': '四大基本力 基本交互作用 強力 弱力 核力 電磁力 重力 Yukawa 湯川 作用距離 庫侖力',
  'energy-forms': '能量轉換 能量守恆 發電機 落錘 終端速度 反電動勢 電磁制動 燈泡 摩擦生熱 位能 動能 轉動動能',
  'inertia-first-law': '伽利略 雙斜面 理想實驗 慣性 第一定律 慣性定律 斜面 滾動 等速直線 摩擦 力學能',
  'force-acceleration': '牛頓第二定律 F=ma 滑車 力學車 光電閘 滑輪 砝碼 吊盤 加速度 平衡摩擦 線性關係',
  'centripetal-stopper': '向心力 甩橡皮塞 橡皮塞 玻璃管 圓錐擺 等速圓周運動 週期 張力 角速度',
  'impulse-ft': '衝量 動量 F-t圖 力感測器 碰撞 緩衝 安全氣囊 恢復係數 彈簧緩衝器 峰值力 接觸時間 impulse momentum',
  'gas-laws':
    '波以耳定律 查理定律 給呂薩克 理想氣體 PV=nRT 針筒 壓力計 絕對零度 外插 死體積 等溫 定容 定壓 Boyle Charles',
  michelson: '麥克森 邁克耳孫 干涉儀 數條紋 LIGO',
  'newton-rings': '牛頓環 等厚干涉 空氣楔 劈尖 半波損失',
  elevator: '電梯變重 視重',
  'bicycle-friction': '腳踏車煞車',
  'half-lens': '鏡頭遮一半',
  'optical-fiber': '光纖 光導管 全反射 臨界角 數值孔徑',
  'prism-dispersion': '三稜鏡 色散 偏向角 最小偏向 白光分光',
  'eye-lens': '眼鏡',
  doppler: '救護車',
  'pv-path': '打氣筒 PV圖',
  'magnetic-induction': '磁鐵穿過線圈 手搖發電',
  'circuit-rc': '燈泡 電容充放電',
  'cathode-ray': '陰極射線管 電子槍 湯姆森 荷質比 速度選擇器',
  'charge-landscape': '電位地形 位能地形 多個點電荷 四極 試探電荷 能量守恆',
  'equipotential-mapping': '導電紙 等電位線描繪 檢流計 探針 電極 Laplace',
  'uniform-field-work': '平行板 均勻電場 作功與路徑無關 保守力 電位差 電位能',
  'conductor-spheres': '導體 靜電平衡 尖端放電 表面電荷密度 等位體 靜電感應 導線連接',
  'dipole-torque': '電偶極 偶極矩 力矩 電位能 水分子 微波爐',
  'magnet-field-lines': '磁鐵 磁力線 磁場 棒磁鐵 圓餅磁鐵 釹鐵硼 鐵粉 指北針 磁針 N極 S極',
  'current-balance': '電流天平 安培力 右手定則',
  'emf-power': '電池 內電阻 端電壓 燈泡亮度 最大功率',
  photoelectric: '光電管 光電子 光電流',
  'millikan-oil-drop': '油滴 基本電荷 電荷量子化',
  'xray-bragg': 'X光 倫琴射線 晶體繞射 布拉格',
  'em-wave': '電磁波 光 無線電波 偏振 馬克士威',
  waveplate: '波片 四分之一波片 半波片 雙折射 方解石 石英 圓偏振 橢圓偏振 Jones'
};

const experimentPrerequisites = {
  'ripple-tank': [['two-source-interference', '先熟悉水面波動的表示法，再看平面波的反射、折射與繞射。']],
  beats: [['two-source-interference', '先理解波的疊加原理，再看頻率相近的兩個聲波如何形成拍。']],
  'melde-string': [['standing-waves', '先認識駐波的節與腹，再用張力改變波速找出共振。']],
  'tuning-fork-resonance': [['resonance-column', '先理解共鳴的概念，再看兩支音叉如何經空氣交換能量。']],
  'wheatstone-bridge': [['emf-power', '先理解串並聯分壓與端電壓，再看電橋平衡時檢流計兩端等電位。']],
  'kirchhoff-loops': [['emf-power', '先理解端電壓 V = ε − Ir 與電功率，再解多個電池的支路電流。']],
  'joule-heating': [['emf-power', '先理解電功率 P = I²R，再用量熱器量出電能轉成的熱。']],
  'meter-conversion': [['emf-power', '先理解串並聯電阻的分流與分壓，再改裝檢流計。']],
  'microwave-bench': [['optical-polarizers', '先用偏振片讀懂馬呂斯定律，再用看得見條紋方向的金屬柵做同樣的實驗。']],
  'internal-resistance': [['emf-power', '先理解端電壓 V = ε − Ir，再由多組量測擬合出 ε 與 r。']],
  'vernier-micrometer': [['measurement-uncertainty', '先理解測量都有不確定度，再看儀器的最小刻度決定讀數精度。']],
  'ticker-tape': [['acceleration', '先理解等加速度直線運動的 x、v、a 關係，再從紙帶點距反推。']],
  'force-table': [['lever', '先理解靜力平衡的條件，再用力桌檢驗共點力的向量和為零。']],
  'powers-of-ten': [['dimensional-analysis', '先熟悉單位與數量級，再用 10 的次方比較物體大小。']],
  'fundamental-forces': [['gravitation-g', '先理解萬有引力，再和電磁力及短程的強、弱作用比較。']],
  'energy-forms': [['energy-track', '先理解力學能守恆，再追蹤能量如何轉成電能、光與熱。']],
  'inertia-first-law': [['energy-track', '先理解力學能守恆與位能、動能互換，再推論無摩擦時小球回到同高。']],
  'force-acceleration': [['atwood', '先理解連體運動 a = Δm·g／總質量，再看滑車與吊盤系統。']],
  'centripetal-stopper': [['circular', '先理解等速圓周運動的向心加速度，再看重物張力如何提供向心力。']],
  'impulse-ft': [['collision', '先理解一維碰撞與動量守恆，再用 F–t 圖面積量衝量。']],
  'gas-laws': [['ideal-gas', '先理解理想氣體分子模型與 PV = nRT，再用針筒與壓力計逐一驗證。']],
  michelson: [['newton-rings', '先看楔形空氣膜的等厚條紋，再把兩面鏡子想成可調厚度的空氣層。']],
  'newton-rings': [['thin-film', '先理解平行薄膜兩道反射光的光程差，再看膜厚隨位置變化時的等厚條紋。']],
  'current-balance': [['wire-magnetic-field', '先確認電流會產生磁場，再看外加磁場對電流的作用力。']],
  'cathode-ray': [['two-charges', '先區分電場、電位和電位能，再看電子經電位差獲得的動能。']],
  'charge-landscape': [['two-charges', '先看兩個電荷的電力線與等位線，再擴充到多電荷與電位地形。']],
  'equipotential-mapping': [['charge-landscape', '先知道等位線與電力線互相垂直，再到導電紙上實際描出等位線。']],
  'uniform-field-work': [['work', '先理解作功 W = F·d，再看電力作功只和起終點電位差有關。']],
  'conductor-spheres': [['electroscope', '先理解感應與接地，再看導體整體等電位、電荷分布在表面。']],
  'magnet-field-lines': [['two-charges', '先看電力線從正電荷出發、終止於負電荷，再比較磁力線為何沒有起點與終點。']],
  'wire-magnetic-field': [['magnet-field-lines', '先用磁鐵與磁針認識磁場方向，再看電流產生的磁場。']],
  'dipole-torque': [['torque', '先理解力矩與轉動，再看等大反向的兩個電力如何產生力矩。']],
  'charged-particle': [['circular', '先讀向心加速度，再辨認磁力提供的向心分量。']],
  'eddy-current': [['magnetic-induction', '先辨認磁通變化率與感應電壓，再觀察閉合導體的電流。']],
  'generator-transformer': [['magnetic-induction', '先用磁鐵穿線圈理解法拉第定律，再看週期性磁通。']],
  'rlc-resonance': [['circuit-rc', '先讀取電阻和電容的端電壓，再比較交流相位。']],
  'carnot-engine': [['pv-path', '先用 P–V 圖面積理解作功，再比較封閉循環。']],
  'matter-wave': [['diffraction-amplitudes', '先比較相干的雙縫分布，再觀察逐次探測事件。']],
  'hydrogen-orbitals': [['quantum-well', '先區分波函數和機率密度，再觀察三維點雲。']],
  'pn-junction': [['two-charges', '先區分電場、電位和電位能，再讀接面的能帶障壁。']],
  'nuclear-binding': [['radioactive-decay', '先辨認核種和反應前後的變化，再比較質量差。']],
  waveplate: [['optical-polarizers', '先用馬呂斯定律讀懂偏振片的透射，再看波片如何改變偏振態。']]
};

const learningActivities = {
  'ripple-tank': [
    '障礙物轉 45° 時，反射波往哪個方向走？',
    '模式 0 改角度並開射線標示，讀出反射角。',
    '反射角等於入射角；模式 1 中 sinθ₁/sinθ₂ 等於 v₁/v₂。',
    '模式 2 把縫寬由寬調窄，看第一暗紋角怎麼變（sinθ = λ/a）。'
  ],
  beats: [
    'f₁ = 256 Hz、f₂ ≈ 253 Hz 時，每秒有幾拍？',
    '調夾子質量，看示波器上標出的拍週期。',
    '拍頻等於 |f₁ − f₂|；振幅比調成 0.5 時，包絡最小值等於 |A₁ − A₂|。',
    '讓 f₁ = f₂，確認沒有拍。'
  ],
  'melde-string': [
    '3 個腹需要的砝碼是 4 個腹的幾倍？',
    '開掃描模式並展開圖表，找出各共振峰。',
    'n√M 固定，波節間距等於 v/(2f)。',
    '改頻率或弦長，再找一次共振。'
  ],
  'tuning-fork-resonance': [
    '同頻時敲 A，多久後 B 振動最大？',
    '把耦合強度加倍，看能量交換週期。',
    '交換週期與耦合成反比；在 B 上加夾子後，B 的最大能量明顯下降。',
    '把阻尼設為 0，確認總能（含耦合能）守恆。'
  ],
  'wheatstone-bridge': [
    '四電阻電橋中，R₃ 要調到多少，檢流計才歸零？',
    '拖動 R₃；或切換到滑線電橋並播放，看 I_G 在哪裡變號。',
    '用零點 l 算 Rₓ = R·l/(L−l)，和真值比較；誤差受 1 mm 讀數限制。',
    '改 ε 或 R_G：零點位置不變，但零點附近的靈敏度會改變。'
  ],
  'kirchhoff-loops': [
    '哪一條支路的電流會是負的？',
    '調整 ε₂ 讓右支路電流歸零；看巡行點走完一圈迴路。',
    '節點流入等於流出；每個迴路 ΣΔV = 0；ε₁I₁ + ε₂I₂ = ΣI²R。',
    '把左右參數互換，或讓某個電池被充電（εI < 0）。'
  ],
  'joule-heating': [
    '電流加倍時，一開始的升溫率變成幾倍？',
    '把散熱係數設 0 播放；再打開散熱，並提早關閉電流。',
    '無散熱時推算比熱 = 4186 J/(kg·K)、J = 4.186 J/cal；有散熱時推算值偏大。',
    '改水量與量熱器熱容量，觀察冷卻曲線的時間常數 τ = H/k。'
  ],
  'meter-conversion': [
    '分流電阻要比 R_g 大還是小？',
    '改量程、負載電阻與分壓電阻並播放，電源電壓 8 秒內由 0 升到 ε。',
    '滿刻度時檢流計電流恰好是 I_g；看負載誤差—電阻圖。',
    '用伏特計測高電阻分壓時讀數明顯偏低，所以伏特計內阻要大。'
  ],
  'microwave-bench': [
    '金屬條沿鉛直方向時，鉛直偏振的微波會通過還是被擋住？',
    '把第一片設 90°，轉動第二片，看讀數怎麼隨夾角改變。',
    '金屬條與電場平行時讀數為 0；兩片條互相平行時讀數為 100。',
    '切到駐波模式，量出相鄰極小的間距，算波長與頻率；再開實驗數據模式自己量一次。'
  ],
  'ohm-multimeter': [
    '電壓變成兩倍，定值電阻與小燈泡的電流都會變成兩倍嗎？',
    '移動滑鍵，看兩個電表；再換成小燈泡。',
    '定值電阻的 V ÷ I 幾乎不變；小燈泡越亮，V ÷ I 越大。',
    '把伏特計內阻調到 1 kΩ，比較兩種正確接法的誤差；再開實驗數據模式量未知電阻。'
  ],
  'internal-resistance': [
    'V–I 圖的截距和斜率各代表什麼？',
    '播放，變阻器逐步滑動、資料點逐一出現；再切換接法並調小 R_V。',
    '理想電表、無雜訊時擬合精確還原 ε 與 r；兩種接法分別偏移成 ε′ = εR_V/(R_V+r)、r′ = r∥R_V 或 r′ = r + R_A。',
    '加雜訊、換種子、增加資料點數，看擬合結果的穩定度。'
  ],
  'vernier-micrometer': [
    '同一物體用 10、20、50 分度游標，最大誤差各是多少？',
    '切換分度並調整長度，看哪一條刻線變紅（對齊）。',
    '修正零點誤差後，誤差都不超過精度的一半。',
    '切到螺旋測微器，調整長度讓套筒跨過 0 格，觀察半毫米刻線何時露出。'
  ],
  'ticker-tape': [
    'a = 1.2 m/s²、50 Hz 時，相鄰計數點距離每次增加幾 cm？',
    '播放，看攤開紙帶上標示的間距。',
    'Δs = aT² = 1.20 cm，中點平均速度的點落在 v–t 直線上。',
    '改成 25 Hz 或切到懸掛重物＋摩擦模式，看 T、Δs 與推得的 a 怎麼變。'
  ],
  'force-table': [
    '200 g 在 0°、150 g 在 90°，平衡力是幾 g、什麼方向？',
    '自動模式播放，2 秒時掛上平衡力。',
    '平衡力為 250 g、方向 216.9°，三力首尾相接成封閉三角形。',
    '自訂模式把第三力偏 10°，看小環往哪個方向靠向插銷，並和缺口方向比較。'
  ],
  'powers-of-ten': [
    '從人放大到地球，要跨幾個 10 倍？',
    '把起點設 0、終點設 7，然後播放。',
    '對照事件標籤與「與上一級比值」讀值，數出跨過的數量級。',
    '改成由 27 縮到 −15，看原子核與原子之間空白的尺度。'
  ],
  'fundamental-forces': [
    '兩質子間電磁力與重力的比值，會隨距離改變嗎？',
    '以模式 0 由 0.1 fm 掃描到 1 m。',
    'log(電磁/重力) 恆為約 36.09；看事件標籤記下排序交換的距離。',
    '切到固定模式，比較 1 fm 與 100 fm 時強作用的大小。'
  ],
  'energy-forms': [
    '燈泡電阻變小時，重物落得較快還是較慢？',
    '把 R 由 50 Ω 調到 2 Ω，各播放一次。',
    '核對終端速度 v_t = mgr²/(k²/R + b)，以及達終端速度後燈泡功率約等於 mgv。',
    '把 k 與摩擦設為 0，看位能全部變成平動與轉動動能。'
  ],
  'inertia-first-law': [
    '無摩擦時把右斜面從 30° 降到 10°，小球到達的高度會變嗎？沿斜面走多遠？',
    '設 μ = 0，逐步把 θ₂ 降到 0°，每次都播放。',
    '每次都回到高度 h，斜面路程等於 h/sinθ₂；水平時速度一路不變。',
    '加入摩擦，再切換滑動與滾動：滾動較慢（速度為 √(5/7) 倍）但爬到相同高度。'
  ],
  'force-acceleration': [
    '固定總質量時，a–F 直線會通過原點嗎？斜率是多少？',
    '在模式 0 開啟平衡摩擦，播放 6 組並看記錄板逐點出現。',
    '點落在過原點的直線上，斜率倒數等於總質量；用 mg/M 估計 a 永遠偏大。',
    '關閉平衡摩擦：直線出現 −μg 截距；切到模式 1，a 對 1/M 落在 mg/M 線下方，差距為 m/(M+m)。'
  ],
  'centripetal-stopper': [
    'm、L 固定，M 變成 4 倍，週期變成幾倍？',
    '一次只改 M、L 或 m，讀週期與圓錐角 φ。',
    'P = 2π√(mL/(Mg))，M 變 4 倍週期減半；cosφ = m/M 與 L 無關；合力水平且等於 T sinφ。',
    '把 M 調到只比 m 稍大，繩明顯下垂；M ≤ m 時無法轉動，頁面會提示。'
  ],
  'impulse-ft': [
    '把軟緩衝器換成硬的，F–t 曲線的峰值、寬度、面積各怎麼變？',
    '調 k 與比較用 k，打開「F–t 比較圖」。',
    '兩條曲線面積（衝量）相同，硬的峰值高、時間短。',
    '加大阻尼 ζ，反彈速率與衝量變小，衝量從 2mv₀ 往 mv₀ 接近。'
  ],
  'gas-laws': [
    '連接管有死體積時，只用刻度讀數算 PV 會是定值嗎？',
    '在波以耳模式把 V₀ 由 0 調到 10 mL，橫軸切換 V、1/V、1/(V+V₀)。',
    '刻度 PV 會飄，P(V+V₀) 固定；P–1/(V+V₀) 是過原點的直線。',
    '切到定容或定壓加熱，把直線外插到 −273 °C；定壓模式只用刻度 V 外插時零點會偏高。'
  ],
  waveplate: [
    '45° 線偏振光穿過 λ/4 片後，會變成什麼偏振態？',
    '起偏 45°、快軸 0°、延遲 0.25 λ，觀察電場末端的軌跡，再轉動檢偏片看強度。',
    '快、慢軸分量振幅相等且相差 90°，合成圓偏振：軌跡是圓，任何檢偏角的強度都是 50%。',
    '改成 λ/2 片，起偏 0°、快軸 30°，預測出射線偏振的方向（2α − θₚ），再用檢偏片找出消光角。'
  ],
  michelson: [
    '讓鏡子移動，中心每亮暗循環一次，鏡子移動了多少？',
    '播放等速移動，數中心經過的條紋數 N，再讀實際位移。',
    '中心每變化一條，光程差改變 λ、鏡子移動 λ/2，所以 ΔL = Nλ/2。',
    '把臂長差調到接近 0 並加大傾角，觀察同心環變成直條紋。'
  ],
  'newton-rings': [
    '牛頓環的中心是亮點還是暗點？為什麼？',
    '在反射光下讀第 1、4、9 條暗環半徑，再切換到透射光比較中心。',
    '接觸點膜厚為零，只剩半波損失的 π，所以反射中心是暗點；暗環半徑比為 1:2:3。',
    '在空氣膜中注入水，預測環半徑縮小的比例，再改用楔形膜看條紋間距。'
  ],
  'optical-polarizers': [
    '首末兩片互相垂直時，插入第三片會更暗嗎？',
    '固定非偏振入射與末片 90°，比較移除中間片及放入 45° 中間片時的輸出。',
    '交叉兩片時輸出近零。中間片讓偏振方向先轉至 45°，再通過末片，理想輸出為入射強度的 12.5%。',
    '將入射改成沿首片的線偏振光，解釋同一組偏振片的輸出為何變成 25%。'
  ],
  'hydrostatic-buoyancy': [
    '方塊完全浸沒後，繼續向下壓會增加浮力嗎？',
    '保留 0.5 m 高方塊，手持底面深度先設 0.8 m，再設 1.2 m。比較頂底表壓及浮力。',
    '上下表壓一起增加，壓差不變，因此浮力不變。',
    '切換浮力平衡，將方塊密度設為液體的 70%，預測浸沒比例。'
  ],
  acceleration: [
    '車輛正在向前減速時，位置圖還會上升嗎？',
    '把初速設為 4 m/s、加速度設為 −2 m/s²。暫停在第 1 秒，依序切換位置、速度與加速度圖，讓三次讀值共用同一時刻。',
    '第 1 秒仍向前移動。位置圖斜率為正，速度圖斜率為負。第 2 秒速度過零，位置圖在此轉折。',
    '把初速反向，再從速度圖的有號面積解釋前兩秒的位移。'
  ],
  lever: [
    '較輕的重物能平衡另一端較重的重物嗎？',
    '用左側 2 kg、3 m，右側 3 kg、2 m，比較左右力矩。把左側力臂縮短至 2 m，觀察合力矩。',
    '兩側質量與力臂的乘積相等時力矩平衡。縮短左側力臂後，右側力矩較大。',
    '把兩側質量同時加倍，說明合力矩與支點支持力各如何改變。'
  ],
  'conveyor-friction': [
    '馬達經輸送帶作的功，會全部變成箱子的動能嗎？',
    '選等加速模式，把帶初速設 2 m/s、箱子初速和帶加速度設零。切換圖表中的動能、摩擦熱和驅動功，記下同一時刻的讀值。',
    '箱子滑動時，接觸傳入的功分成箱子動能增加與摩擦熱。開始同速後，這組設定下摩擦熱停止累積。',
    '把箱子初速改成與帶速相同，預測這次是否有摩擦熱。'
  ],
  'basic-waves': [
    '橫波波峰向右移動時，標記的質點會一起往右嗎？',
    '用模式 1 橫波，查看標記點與波峰，開啟追蹤點位移圖。保持波長不變並調高波速。',
    '波峰沿繩向前，標記點留在原來的橫向位置並上下振動。波速變大時，固定波長下的週期縮短。',
    '換成模式 2 縱波，說明粒子的振動方向與整體傳播方向。'
  ],
  'pv-path': [
    '同一起點和終點，作功一定相同嗎？',
    '保留預設起終點，播放兩條路徑並開啟 P–V 圖。比較面積與末端內能。',
    '淨作功依路徑而異，內能變化只取決於起終狀態。',
    '切換成循環，解釋內能變化歸零後，淨吸熱與淨作功為何相等。'
  ],
  'magnetic-induction': [
    '磁鐵到線圈中心時，電壓會最大嗎？',
    '先看磁通圖，再用同一播放位置查看感應電壓。',
    '中心磁通達極值，變化率為零，感應電壓也過零。',
    '把速度設零，說明有磁通時為何仍可沒有電壓。'
  ],
  'emf-power': [
    '電池接上較小的電阻，燈泡一定比較亮嗎？',
    '固定 ε 與 r，打開功率—外電阻圖，把燈泡電阻從 0.5 Ω 慢慢調大，讀負載功率與端電壓。',
    '電流變大時內耗 I²r 也變大；負載功率在 R外 = r 時最大，此時效率只有 50%。',
    '改成兩燈串聯與並聯，說明哪種接法更接近最大功率條件。'
  ],
  'circuit-rc': [
    '電容加倍，充電到同一比例要多久？',
    '選 RC 充電，閉合開關，固定電阻並把電容加倍。以電容電壓圖找 63% 時刻。',
    '電壓到達約 63% 的時間為 RC，電容加倍後時間加倍。',
    '改成放電，說明相同時間常數後剩餘的電壓比例。'
  ],
  photoelectric: [
    '低於截止頻率時，提高光強能打出電子嗎？',
    '把頻率設為 400 THz、逸出功設為 2.3 eV，遏止電壓設零。提高固定光子流率。',
    '每顆光子能量仍低於逸出功，模型中的發射率維持零。',
    '換成較低逸出功的材料，預測同一頻率能否放出電子。'
  ],
  'blackbody-radiation': [
    '溫度加倍時，峰值與總出射度會怎麼變？',
    '把比較溫度設為 3000 K，主溫度從 3000 K 調到 6000 K。開啟光譜圖。',
    '波長光譜峰值縮短為一半，總出射度變成 16 倍。',
    '把兩溫度設為 4000 K 和 8000 K，解釋比例為何相同。'
  ],
  'hydrogen-spectrum': [
    '同一對能階，吸收和發射會用不同波長嗎？',
    '固定兩個能階，切換吸收及發射。比較躍遷方向和波長。',
    '方向相反，能量差的絕對值與波長相同。',
    '換更大的能階差，預測對應波長會變長或變短。'
  ],
  'millikan-oil-drop': [
    '怎樣由油滴的運動找出它帶的電荷？',
    '電壓設為 0，記下下落速度；再調整電壓到油滴幾乎不動，用 qV/d = mg 算電荷。',
    '下落速度給出半徑與質量，懸浮時電力等於重力，算出的電荷是基本電荷的整數倍。',
    '開啟電荷分布圖，由各峰間距估計基本電荷。'
  ],
  'xray-bragg': [
    '提高 X 光管電壓，光譜的短波端會怎麼變？',
    '改變電壓，讀光譜的截止波長，再固定 Kα 轉動掠射角找各階反射。',
    'λmin = hc/eV；掠射角滿足 2d sinθ = nλ 時才有強反射。',
    '改變晶面間距，預測最高階數並用角度掃描驗證。'
  ],
  'em-wave': [
    '電磁波的電場、磁場與傳播方向有什麼關係？',
    '保留線偏振，觀察 E、B 和傳播軸；轉動偏振方向，比較 E 與 B 的方向。',
    'E、B 互相垂直，也垂直於傳播方向；E×B 指向前進方向，且 E/B 等於光速。',
    '頻率加倍，預測波長與 E/B 的變化，再改成圓偏振比較。'
  ],
  'optical-fiber': [
    '光從光纖端面斜射進去，入射角多大時會從側面漏出來？',
    '在直光纖中逐步加大入射角，記下開始逸出的角度，與 NA 算出的受光角比較。',
    'sin θc = n₂/n₁，sin θa = √(n₁² − n₂²)；牆面入射角 φ ≥ θc 才全反射。',
    '把光纖彎曲並縮小半徑，找出光開始逸出的半徑，觀察逸出發生在彎道哪一側。'
  ],
  'prism-dispersion': [
    '白光通過三稜鏡後，哪一色偏折最多？偏向角會隨入射角一直變大嗎？',
    '固定頂角與材料，拖動入射角找參考色偏向角的最小值，觀察稜鏡內光線的方向。',
    '最小偏向時光路對稱、稜鏡內光線平行底邊；n = sin[(A+δmin)/2]/sin(A/2) 可回推折射率。',
    '換成重火石玻璃並加大頂角，預測哪些顏色先在第二面全反射，再用讀值驗證。'
  ],
  'radioactive-decay': [
    '過一個半衰期，每次都剛好剩一半嗎？',
    '在一個半衰期對應的時間讀值，換三個不同種子。',
    '理論期望是初始數的一半，單次取樣會波動。',
    '增加樣本數，再比較相對偏差的典型大小。'
  ],
  'thin-film': [
    '膜厚設零後，薄膜折射率還影響反射嗎？',
    '把膜厚設零，在固定基底下改薄膜折射率並比較光譜。',
    '兩界面在零膜厚時合併為空氣與基底的界面。',
    '把膜厚調回非零，解釋反射為何開始依波長變化。'
  ],
  'matter-wave': [
    '逐一到達的電子能累積出干涉條紋嗎？',
    '固定種子播放至終點。切換路徑資訊並比較兩種落點與機率密度圖。',
    '相干時可逐漸看見條紋，完整路徑資訊時兩路機率相加。',
    '提高加速電壓，預測相干條紋間距。'
  ],
  'parallel-capacitor': [
    '插入介電質時，固定電壓和固定電荷會有何不同？',
    '維持板距 4 mm，把介電常數設為 4，分別播放兩種接線模式。',
    '兩者電容都增至四倍。接電源時電荷增加，斷開時電壓下降。',
    '改為只縮小板距，說明哪兩個量受接線條件限制。'
  ],
  'gauss-surface': [
    '球內電荷偏離中心，總通量會改變嗎？',
    '播放點電荷從球心穿出，對照場箭頭與精確淨通量。',
    '局部法向場會改變，球內淨通量固定。電荷出界後淨通量為零。',
    '反轉電荷，說明內部淨通量與場方向如何變化。'
  ],
  'quantum-well': [
    '定態與疊加的機率密度都會變嗎？',
    '將較高能階的機率權重從 0 調到 0.5，分別播放並觀察機率密度。',
    '單一定態的密度固定，兩個能階疊加的交叉項會隨相位改變。',
    '把井寬加倍，從讀值確認能階差及相位週期的改變。'
  ],
  'hydrogen-orbitals': [
    '2s 和 2p_z 都有相同的節面嗎？',
    '固定種子與點數，旋轉比較兩種點雲，再開啟徑向機率圖。',
    '2s 在特定半徑有球形節面，2p_z 有平面節點。',
    '切換 1s，說明為何中心附近的空間機率密度與徑向機率不是同一量。'
  ],
  'pn-junction': [
    '哪一側耗盡區較寬？',
    '固定反偏壓，先把 P 側濃度設低於 N 側，再互換濃度。',
    '摻雜較低的一側耗盡區較寬，兩側固定電荷量仍相抵。',
    '改為正偏壓，預測總耗盡寬度和障壁如何改變。'
  ],
  'rlc-resonance': [
    '電流峰值與相位過零會同時出現嗎？',
    '開啟共振曲線，將頻率滑到最接近共振讀值的位置，比較兩側相位。',
    '電抗在共振處互相抵消，電流達峰值，電壓與電流同相。',
    '提高電阻後，說明峰值變小與共振頻率是否改變。'
  ],
  'eddy-current': [
    '導電管會讓磁鐵更快落下嗎？',
    '使用同一磁鐵，分別播放絕緣管和導電管。讀取底端的實際模型時間與焦耳熱。',
    '導電時感應電流產生阻尼，下落較久，部分機械能轉成焦耳熱。',
    '增加等效環電阻，說明下落時間如何接近絕緣管結果。'
  ],
  'carnot-engine': [
    '調大膨脹比，熱機效率會提高嗎？',
    '固定兩熱源溫度，對照兩個膨脹比的 P–V 面積、淨作功和效率。',
    '膨脹比增大時，淨作功和吸熱一起增加，效率仍由兩溫度決定。',
    '降低冷源溫度並保持熱源不變，預測效率變化。'
  ],
  'wire-magnetic-field': [
    '把電流反向，磁針必定掉頭 180° 嗎？',
    '固定探針位置，在有背景場及背景場為零時各反轉一次電流。',
    '導線磁場一定反向，有背景場時磁針指向兩者的合場。',
    '在無背景場時把距離加倍，預測磁場大小和方向。'
  ],
  'current-balance': [
    '把電流與磁場的夾角從 90° 調成 30°，天平平衡所需的電流會變大還是變小？',
    '固定砝碼、B 與 L，在兩個夾角下各播放一次，記下事件列出的平衡電流。',
    '磁力只取決於垂直磁場的分量 B sinθ，夾角變小時需要更大的電流；θ = 0° 時磁力為零，無法平衡。',
    '把電流反向，用右手定則預測磁力方向，說明天平為何往另一邊傾。'
  ],
  'cathode-ray': [
    '只加偏向電壓時，把加速電壓加倍，螢幕上的光點偏移會減半嗎？',
    '固定偏向電壓與板長，比較加速電壓 1000 V 與 2000 V 的光點偏移 Y。',
    '偏移與 1/v₀² 成正比，而 v₀² 與加速電壓成正比，所以加速電壓加倍時偏移減半。',
    '再加上磁場，把光束調回直線，用 E/B 求速度並推算電子的荷質比。'
  ],
  'charge-landscape': [
    '把正、負試探電荷放在同一點由靜止釋放，它們會往同一個方向走嗎？',
    '選偶極組合，分別用 +1 nC 與 −1 nC 試探電荷播放，再切到「位能 qV 地形」比較兩者路徑。',
    '正電荷往低電位走、負電荷往高電位走；但在位能 qV 地形上兩者都是往下坡滾，K + qV 維持不變。',
    '改成同號等量組合，把試探電荷放在兩電荷中央附近，說明零電場點是穩定還是不穩定。'
  ],
  'equipotential-mapping': [
    '平行長條電極之間的等位線，間距會相等嗎？兩點電極呢？',
    '分別選平行長條與兩點電極，把參考探針放在同一位置，拖曳手動探針找出檢流計歸零的點，看描下的點怎麼排列。',
    '平行長條之間等位線是等距直線（均勻電場）；兩點電極附近等位線變密、彎曲，電場較強。',
    '打開理論等位線與電力線，檢查每個交點是否互相垂直。'
  ],
  'uniform-field-work': [
    '把電荷從 A 移到 B，走 L 形路徑和直線路徑，電力作功會不同嗎？',
    '固定 A、B，依序切換四種路徑播放，記下抵達 B 時的 W電。',
    '四種路徑作功都等於 q(V_A − V_B)；水平段垂直於電場，作功為零。',
    '選閉合路徑回到 A，說明淨作功為零代表電力是保守力。'
  ],
  'conductor-spheres': [
    '一大一小兩顆導體球用導線相連後，哪一顆的表面電荷密度較大？',
    '設球 1 半徑 3 cm、球 2 半徑 1 cm，選「已連接」，比較兩球電荷與表面短棒長度。',
    '兩球電位相同，大球電荷較多，但小球表面電荷密度與表面電場較大，這就是尖端放電的原因。',
    '改成「斷開」：球 2 淨電荷為零，觀察近側與遠側的感應電荷，再播放看探針在導體內的電位。'
  ],
  'magnet-field-lines': [
    '兩根棒磁鐵由 N 對 S 改成 N 對 N，兩磁鐵之間的磁力線會怎麼變？',
    '固定磁鐵1，拖曳磁鐵2 使 N 對 S、再旋轉成 N 對 N，各把磁針拖到兩磁鐵正中間觀察。',
    'N 對 S 時磁力線直接連接兩極、中間磁場很強；N 對 N 時磁力線互相排開，中間出現 |B| ≈ 0 的點，磁針幾乎不受力。',
    '把其中一個換成圓餅磁鐵並調弱剩磁，預測零磁場點會往哪一邊移動，再拖曳磁針驗證。'
  ],
  'dipole-torque': [
    '偶極兩端受力等大反向、淨力為零，它還會轉動嗎？',
    '把 θ₀ 設為 90°，播放並觀察力矩方向與夾角變化。',
    '兩個力不在同一直線上形成力偶，力矩 pE sinθ 使偶極轉向電場方向，在 θ = 0 附近來回擺動。',
    '加入阻尼，說明偶極最後停在電位能最低的方向（p 與 E 同向）。'
  ],
  'charged-particle': [
    '電荷反向會讓速度變慢嗎？',
    '固定夾角與速率，切換電荷正負，比較軌跡和速率讀值。',
    '繞轉方向反向，速率不變，因為磁力與速度垂直。',
    '將夾角設為 0° 和 90°，說明兩種極限軌跡。'
  ],
  'generator-transformer': [
    '二次側匝數加倍，輸出電壓會加倍嗎？',
    '切換變壓器模式，保持一次側設定與電阻，改二次側匝數並比較電壓峰值。',
    '理想變壓器電壓比等於匝數比，固定負載電阻時功率隨電壓平方增加。',
    '切換發電機，說明磁通過零時為何電壓可達極值。'
  ],
  'rutherford-scattering': [
    '正電荷散開或集中，哪種更容易造成背向散射？',
    '用 12 MeV、碰撞參數 0 fm、擴散半徑 140 fm 比較兩條軌跡。',
    '集中電荷使粒子折返，擴散電荷使粒子穿過。',
    '略增碰撞參數，檢查大角偏轉會如何改變。'
  ],
  'nuclear-binding': [
    '融合與分裂都放能時，產物和反應物的質量有何差異？',
    '分別播放氘氚融合與鈾分裂，查看兩組產物的 Q 值。',
    '兩組 Q 值均為正，產物總質量較小，差值轉成反應能量。',
    '用反向反應解釋為何須供應同等能量。'
  ],
  'bicycle-friction': [
    '踩踏加速時，兩輪摩擦力會指向同一方向嗎？',
    '保留後輪驅動，把兩輪煞車力矩設為零。記錄兩個輪下箭頭和摩擦力讀值，再把驅動力矩設為零重做。',
    '後輪受向前摩擦力，前輪受向後摩擦力。前輪靠接觸力矩增加轉速。兩個力矩控制都歸零後，理想等速滑行時兩輪摩擦力為零。'
  ],
  bungee: [
    '繩索剛拉直後，跳躍者的下落速率還會增加嗎？',
    '把阻尼設為零並保留預設的其他參數。開啟鉛直速度時間圖，依序查看首次拉直、合力為零和最低點的標記。',
    '繩索剛拉直時伸長量為零，合力仍向下。彈力等於重力時，向下速率達極值。最低點的速度才首次回到零。'
  ],
  'half-lens': [
    '遮住一半透鏡，屏幕上的像會少一半嗎？',
    '保持屏距／理想像距為 1，開啟抽樣光線，把遮擋高度從 0% 調到 50%。比較十字像和相對光量讀值。',
    '像點的位置維持不變，開孔面積與相對光量都減半。試把屏幕移離焦平面，再觀察光斑形狀。'
  ],
  'diffraction-amplitudes': [
    '單縫只有一個開口，暗紋從哪裡來？',
    '選模式 2 單縫，將波長設為 400 nm、縫寬設為 100 μm、屏距設為 3 m。開啟分量顯示，從屏幕中央掃到約 12 mm 的第一條暗紋。',
    '中央各分量同相，合向量較長。暗紋處，各區間的場向量相消。換成模式 3 雙縫，仍可用先加場、再取模平方解釋亮暗。'
  ]
};

function buildLearningMap(catalogue) {
  const assignments = new Map();
  const chapters = learningBranches.flatMap(([branch, color, rows]) =>
    rows.map(([id, title, groups, topics]) => ({
      branch,
      color,
      id,
      title,
      groups: groups.split(' '),
      topics: topics.map(([name, ids]) => ({ name, ids: ids.split(' ').filter(Boolean), labs: [] }))
    }))
  );
  for (const chapter of chapters) {
    for (const topic of chapter.topics) {
      for (const id of topic.ids) {
        if (assignments.has(id)) throw new Error('重複的實驗歸屬 ' + id);
        assignments.set(id, { chapter, topic });
      }
    }
  }
  for (const lab of catalogue) {
    let placement = assignments.get(lab.id);
    if (!placement) {
      const chapter = chapters.find(item => item.groups.includes(lab.group));
      if (!chapter) throw new Error('實驗缺少地圖歸屬 ' + lab.id);
      let topic = chapter.topics.find(item => item.name === lab.group);
      if (!topic) {
        topic = { name: lab.group, labs: [] };
        chapter.topics.push(topic);
      }
      placement = { chapter, topic };
    }
    placement.topic.labs.push(lab);
  }
  return chapters;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { buildLearningMap, prerequisites };
