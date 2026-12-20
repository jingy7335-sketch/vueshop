/**
 * 离线图片的公共配置
 * 这个文件不能引用 '@/...' 别名或 Vue / Pinia：下载脚本 scripts/fetch-mock-images.mjs 也会直接用 Node 导入它。
 */

/** DummyJSON 图片 CDN 的地址前缀 */
export const CDN_ORIGIN = 'https://cdn.dummyjson.com/'

/** 本地图片放在 public/ 下的目录名（访问路径为 BASE_URL + 'mock-images/...'） */
export const LOCAL_IMAGE_DIR = 'mock-images'

/** 每件商品下载详情页多图的前几张（缩略图全部下载）；离线数据也只返回这几张 */
export const LOCAL_IMAGES_PER_PRODUCT = 2

/** 镜像清单文件名（放在 public/mock-images/ 下，由下载脚本生成） */
export const MANIFEST_FILE = 'manifest.json'
