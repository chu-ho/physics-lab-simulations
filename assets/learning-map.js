'use strict';
// 學習地圖的共用章節資料：四主線十九章、先備關係、學習層次、別名與探究活動。
// 由 atlas.js（路線圖與星圖）與 tools/build-map-fallback.cjs 使用。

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
          ['運動圖表與參考系', 'acceleration pursuit river relative-motion incline-shadow'],
          [
            '拋體運動',
            'projectile stairs inclined-projectile vertical airplane-drop safe-parabola shoot-monkey optimal-projectile'
          ],
          ['天體運動與觀察', 'celestial-sphere sun-earth moon-earth sun-earth-moon'],
          ['測量與不確定度', 'measurement-uncertainty dimensional-analysis']
        ]
      ],
      [
        '1.2',
        '動力學',
        '牛頓定律 動力學 圓周與轉動 振動 萬有引力',
        [
          [
            '受力與摩擦',
            'drag friction incline elevator bicycle-friction conveyor-friction atwood table-pulley moving-atwood recoiling-wedge noninertial'
          ],
          [
            '動量與碰撞',
            'collision collision-2d ballistic-pendulum projectile-explosion center-of-mass ball-rod rough-bounce rocket ring-ball person-boat'
          ],
          [
            '圓周與轉動',
            'circular banked conical torque rolling angular-momentum massive-pulley belt-wheels bike-turn half-circle pulled-spool hole-table'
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
          ['平衡與力矩', 'lever block-stack slip-or-tip self-pull'],
          ['靜水壓與浮力', 'hydrostatic-buoyancy']
        ]
      ],
      [
        '1.4',
        '能量',
        '能量與動量',
        [['作功與能量守恆', 'work energy-track vertical-circle vertical-spring joule-experiment power-hoist']]
      ],
      [
        '1.5',
        '熱力學',
        '熱學',
        [
          ['氣體狀態與熱過程', 'ideal-gas pv-path adiabatic-pistons'],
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
          ['波形與傳播', 'basic-waves wave-function string-interface string-wave-energy wave-polarization'],
          ['疊加與駐波', 'standing-waves longitudinal-tube two-source-interference resonance-column'],
          ['聲音與頻譜', 'doppler echo sound-speed vacuum-bell sound-elements violin-fourier fourier-square']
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
          ['偏振與色彩', 'fresnel rgb-lights optical-polarizers waveplate']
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
          ['串並聯與 RC 暫態', 'circuit-rc'],
          ['交流與 RLC 共振', 'rlc-resonance'],
          ['電動勢與電功率', 'emf-power']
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
          ['結合能與反應能量', 'nuclear-binding']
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
  'current-balance': '電流天平 安培力 右手定則',
  'emf-power': '電池 內電阻 端電壓 燈泡亮度 最大功率',
  photoelectric: '光電管 光電子 光電流',
  'millikan-oil-drop': '油滴 基本電荷 電荷量子化',
  'xray-bragg': 'X光 倫琴射線 晶體繞射 布拉格',
  'em-wave': '電磁波 光 無線電波 偏振 馬克士威',
  waveplate: '波片 四分之一波片 半波片 雙折射 方解石 石英 圓偏振 橢圓偏振 Jones'
};

const experimentPrerequisites = {
  michelson: [['newton-rings', '先看楔形空氣膜的等厚條紋，再把兩面鏡子想成可調厚度的空氣層。']],
  'newton-rings': [['thin-film', '先理解平行薄膜兩道反射光的光程差，再看膜厚隨位置變化時的等厚條紋。']],
  'current-balance': [['wire-magnetic-field', '先確認電流會產生磁場，再看外加磁場對電流的作用力。']],
  'cathode-ray': [['two-charges', '先區分電場、電位和電位能，再看電子經電位差獲得的動能。']],
  'charge-landscape': [['two-charges', '先看兩個電荷的電力線與等位線，再擴充到多電荷與電位地形。']],
  'equipotential-mapping': [['charge-landscape', '先知道等位線與電力線互相垂直，再到導電紙上實際描出等位線。']],
  'uniform-field-work': [['work', '先理解作功 W = F·d，再看電力作功只和起終點電位差有關。']],
  'conductor-spheres': [['electroscope', '先理解感應與接地，再看導體整體等電位、電荷分布在表面。']],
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
    '分別選平行長條與兩點電極，把參考探針放在同一位置，播放並觀察記錄點的排列。',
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
