/**
 * 商品中文名映射表
 *
 * DummyJSON 返回的商品标题全是英文。这里按商品 id 维护一份中文名：
 * - 接口数据进入页面前（api/product.js）把 title 换成中文名，英文原名保存在 titleEn；
 * - 有通用中文名的品牌用中文（Apple → 苹果、Rolex → 劳力士），型号保持原样（iPhone 13 Pro）；
 * - 没有收录的 id（接口以后新增的商品）继续显示英文原名，不会显示空白。
 * 注意：中文名是本项目自己维护的本地数据，不是接口返回的。
 */
import { getCategoryName } from './categoryMap'

export const PRODUCT_NAME_MAP = {
  // 美妆 beauty
  1: 'Essence 公主睫毛膏',
  2: '带镜眼影盘',
  3: '丝绒蜜粉盒',
  4: '正红色口红',
  5: '红色指甲油',
  // 香水 fragrances
  6: 'Calvin Klein CK One 香水',
  7: '香奈儿黑色可可香水',
  8: '迪奥真我香水',
  9: '杜嘉班纳闪耀淡香水',
  10: '古驰花悦香水',
  // 家具 furniture
  11: 'Annibale Colombo 双人床',
  12: 'Annibale Colombo 沙发',
  13: '非洲樱桃木床头柜',
  14: 'Knoll 沙里宁行政会议椅',
  15: '带镜木质浴室洗手台',
  // 生鲜食品 groceries
  16: '新鲜苹果',
  17: '牛排',
  18: '猫粮',
  19: '鸡肉',
  20: '食用油',
  21: '黄瓜',
  22: '狗粮',
  23: '鸡蛋',
  24: '鱼排',
  25: '青椒',
  26: '青尖椒',
  27: '罐装蜂蜜',
  28: '冰淇淋',
  29: '果汁',
  30: '猕猴桃',
  31: '柠檬',
  32: '牛奶',
  33: '桑葚',
  34: '雀巢咖啡',
  35: '土豆',
  36: '蛋白粉',
  37: '红洋葱',
  38: '大米',
  39: '汽水饮料',
  40: '草莓',
  41: '盒装抽纸',
  42: '饮用水',
  // 家居装饰 home-decoration
  43: '装饰秋千',
  44: '家庭树相框',
  45: '仿真绿植摆件',
  46: '花盆',
  47: '台灯',
  // 厨房用品 kitchen-accessories
  48: '竹制锅铲',
  49: '黑色铝制杯',
  50: '黑色打蛋器',
  51: '盒装搅拌机',
  52: '碳钢炒锅',
  53: '砧板',
  54: '黄色柠檬榨汁器',
  55: '切蛋器',
  56: '电炉灶',
  57: '细网滤勺',
  58: '餐叉',
  59: '玻璃杯',
  60: '黑色擦丝器',
  61: '手持料理棒',
  62: '冰格',
  63: '厨房筛网',
  64: '厨刀',
  65: '午餐饭盒',
  66: '微波炉',
  67: '树形杯架',
  68: '平底锅',
  69: '餐盘',
  70: '红色食品夹',
  71: '玻璃盖不锈钢汤锅',
  72: '镂空锅铲',
  73: '调料架',
  74: '汤匙',
  75: '托盘',
  76: '木制擀面杖',
  77: '黄色削皮器',
  // 笔记本电脑 laptops
  78: '苹果 MacBook Pro 14 英寸 深空灰',
  79: '华硕灵耀 Pro 双屏笔记本',
  80: '华为 MateBook X Pro',
  81: '联想 Yoga 920',
  82: '全新戴尔 XPS 13 9300 笔记本',
  // 男士衬衫 mens-shirts
  83: '蓝黑格纹衬衫',
  84: '技嘉 Aorus 男士 T 恤',
  85: '男士苏格兰格子衬衫',
  86: '男士短袖衬衫',
  87: '男士方格衬衫',
  // 男鞋 mens-shoes
  88: '耐克 Air Jordan 1 红黑配色',
  89: '耐克棒球钉鞋',
  90: '彪马 Future Rider 训练鞋',
  91: 'Off-White 白红拼色运动鞋',
  92: 'Off-White 红白休闲运动鞋',
  // 男士手表 mens-watches
  93: '棕色皮带手表',
  94: '浪琴名匠系列',
  95: '劳力士切利尼日历 黑色表盘',
  96: '劳力士切利尼月相',
  97: '劳力士日志型',
  98: '劳力士潜航者',
  // 手机配件 mobile-accessories
  99: '亚马逊 Echo Plus 智能音箱',
  100: '苹果 AirPods',
  101: '苹果 AirPods Max 银色',
  102: '苹果 AirPower 无线充电器',
  103: '苹果 HomePod mini 深空灰',
  104: '苹果 iPhone 充电器',
  105: '苹果 MagSafe 外接电池',
  106: '苹果 Watch Series 4 金色',
  107: 'Beats Flex 无线耳机',
  108: 'iPhone 12 MagSafe 硅胶保护壳 梅子色',
  109: '独脚架',
  110: 'iPhone 自拍补光灯',
  111: '自拍杆独脚架',
  112: '演播室摄像机底座',
  // 摩托车 motorcycle
  113: '通用款摩托车',
  114: '川崎 Z800',
  115: 'MotoGP CI.H1 赛车',
  116: '踏板摩托车',
  117: '运动型摩托车',
  // 护肤 skin-care
  118: 'Attitude 绿叶洗手液',
  119: '玉兰油乳木果滋润沐浴露',
  120: '凡士林男士身体面部乳液',
  // 智能手机 smartphones
  121: '苹果 iPhone 5s',
  122: '苹果 iPhone 6',
  123: '苹果 iPhone 13 Pro',
  124: '苹果 iPhone X',
  125: 'OPPO A57',
  126: 'OPPO F19 Pro+',
  127: 'OPPO K1',
  128: '真我 C35',
  129: '真我 X',
  130: '真我 XT',
  131: '三星 Galaxy S7',
  132: '三星 Galaxy S8',
  133: '三星 Galaxy S10',
  134: 'vivo S1',
  135: 'vivo V9',
  136: 'vivo X21',
  // 运动用品 sports-accessories
  137: '美式橄榄球',
  138: '棒球',
  139: '棒球手套',
  140: '篮球',
  141: '篮球框',
  142: '板球',
  143: '板球拍',
  144: '板球头盔',
  145: '板球三柱门',
  146: '羽毛球',
  147: '足球',
  148: '高尔夫球',
  149: '高尔夫铁杆',
  150: '金属棒球棍',
  151: '网球',
  152: '网球拍',
  153: '排球',
  // 太阳镜 sunglasses
  154: '黑色太阳镜',
  155: '经典款太阳镜',
  156: '绿黑撞色眼镜',
  157: '派对眼镜',
  158: '时尚太阳镜',
  // 平板电脑 tablets
  159: '苹果 iPad mini 2021 星光色',
  160: '三星 Galaxy Tab S8+ 灰色',
  161: '三星 Galaxy Tab 白色',
  // 女士上衣 tops
  162: '蓝色娃娃裙',
  163: '少女夏日连衣裙',
  164: '灰色连衣裙',
  165: '短款连衣裙',
  166: '格纹连衣裙',
  // 汽车 vehicle
  167: '克莱斯勒 300 Touring',
  168: '道奇 Charger SXT 后驱',
  169: '道奇 Hornet GT Plus',
  170: '道奇 Durango SXT 后驱',
  171: '克莱斯勒 Pacifica Touring',
  // 女士箱包 womens-bags
  172: '蓝色女士手提包',
  173: 'Heshe 女士真皮包',
  174: '普拉达女士包',
  175: '白色人造皮双肩包',
  176: '黑色女士手提包',
  // 连衣裙 womens-dresses
  177: '黑色女士礼服',
  178: '皮革束腰配半身裙',
  179: '束腰配黑色半身裙',
  180: '豆绿色连衣裙',
  181: 'Marni 红黑套装',
  // 珠宝首饰 womens-jewellery
  182: '绿水晶耳环',
  183: '绿色椭圆耳环',
  184: '热带风耳环',
  // 女鞋 womens-shoes
  185: '黑棕拼色拖鞋',
  186: 'Calvin Klein 高跟鞋',
  187: '金色女鞋',
  188: 'Pampi 女鞋',
  189: '红色女鞋',
  // 女士手表 womens-watches
  190: '万国工程师系列 自动机械表',
  191: '劳力士切利尼月相 女款',
  192: '劳力士日志型 女款',
  193: '女士金色腕表',
  194: '女士腕表',
}

/**
 * 获取商品中文名
 * @param {number|string} id 商品 id
 * @param {string} [fallback] 没有中文名时显示的内容（通常是接口返回的英文原名）
 */
export function getProductName(id, fallback = '') {
  return PRODUCT_NAME_MAP[Number(id)] || fallback
}

/**
 * 把一件商品的 title 换成中文名，英文原名保存在 titleEn
 * 已经转换过（有 titleEn）或没有中文名的商品原样返回
 */
export function localizeProduct(product) {
  if (!product || product.titleEn !== undefined || product.title === undefined) return product
  const zh = PRODUCT_NAME_MAP[Number(product.id)]
  return zh ? { ...product, title: zh, titleEn: product.title } : product
}

/** 关键词里是否包含中文字符 */
export function isChineseKeyword(keyword) {
  return /[\u4e00-\u9fff]/.test(String(keyword || ''))
}

/**
 * 中文关键词匹配：中文商品名或中文分类名包含关键词即命中
 * 例如"手机"会命中所有"智能手机"和"手机配件"分类的商品，"香奈儿"会命中香奈儿香水
 * @param {object} product 已经转换过中文名的商品
 */
export function matchChineseKeyword(product, keyword) {
  const kw = String(keyword || '')
    .trim()
    .toLowerCase()
  if (!kw) return true
  return `${product.title} ${getCategoryName(product.category)}`.toLowerCase().includes(kw)
}
