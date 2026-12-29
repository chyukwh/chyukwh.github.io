# Travel Atlas · United Kingdom

英国篇是一份可离线浏览的静态旅行档案，可独立使用，也可以放在个人网站的 `atlas/uk/` 目录。打开 `index.html` 即可，无需安装依赖。也可以在此目录执行 `python -m http.server 8080 --bind 127.0.0.1`，访问 http://127.0.0.1:8080/ 。

## 地图与旅行手记

首页显示一篇旅行手记。可通过左右箭头切换地点，或从搜索图标打开地点索引。点击地图上的标记或封面照片，可进入全屏详情。密集地点先显示附近地点列表。详情中的缩略图和左右方向键用于切换地点，向下滚动可查看日记、评分和重访记录。

## 旅行时间轴

打开旅行时间轴或访问 `index.html#journal`。默认由早到晚排列。点击年份跳转，地区筛选保留整趟行程，年度地点数按地点编号去重。旅行天数按首尾记录日期计算，只有月份时不推算天数。沉浸与紧凑视图共用同一组数据。

选择「行程地图」可联动浏览年度地图和清单。点击行程定位，再点一次或点右侧箭头打开详情。详情内可以切换目的地，通过「手记与评分」进入原有编辑器。方向键切换旅行，Esc 关闭。

`journal.js` 和 `journal.css` 负责旅行编年史。只有 `journal-order.js` 中已确认的地点顺序才会显示箭头。`journal-days.js` 记录已核实的历史日期分组，同日地点不推断先后。

有配图时，在 assets 中同时提供 `编号.webp` 缩略图和 `full-编号.webp` 详情图，并在 credits.js 记录来源。没有配图的地点使用地形图占位。

## 数据和更新

- `places.js` 收录去重的目的地和路线。使用稳定整数 id、英文名 en、中文名 zh、构成国 region、一个主分类 type、主题 tags 和公共地标近似坐标 point（纬度在前）。中英文界面均使用英文地名，中文别名仅供搜索。英文界面隐藏含中文的私人日记和愿望文字，切回中文后可以查看并编辑原文。路线只放一个示意点，不代表实际起点或精确路线。
- `trips.js` 的每趟行程有独立 id、日期范围 start 与 end、地点 id 列表 places。重访沿用已有地点 id。多地点旅行按一趟计，地点之间的并列关系不代表已验证的步行轨迹。历史行程由旅行线索归组估算。
- `rubric.js` 保留 v1.0 的中英文分项和权重。主分类从 0 到 7 依次为海岸与岛屿、山脉与高地、城市、乡村与小镇、自然景观、历史与文化、徒步路线、特色体验。第 8 组供每次到访使用。分类和精选排序是编辑选择，不对应个人得分。
- 分项只接受 0–100 整数。空值不参与加权，0 分计入。原始有效权重不足 60% 不公布总分，60% 起可给暂定分，80% 起参与同类排名。总分最后一步四舍五入至一位小数，同分并列。客观地理信息不参与评分。
- `app.js` 负责筛选、地图、时间轴、统计和浏览器内编辑，`style.css` 控制布局。中英文切换保留地名原文。地图底图使用英文地名，不依赖在线地图服务。
- 修改数据后运行 `node check.mjs` 核验引用、权重与边界条件。上传公开目录前运行 `node check.mjs --public`，另行人工复核新增文字、坐标及配图。
- 只需编辑源数据即可长期归档。日常浏览可从愿望清单添加新地点，填写实际日期和近似位置后转为到访。从已有地点详情可以另记一次重访。两种操作均计作独立行程。一次包含多个目的地的旅行应在 trips.js 统一分组。

## 私密数据

公开版收录已结束旅行的日期、公共地标、精选双语手记和筛选后的个人摄影。图片和数据文件可被下载。原片、定位导出、私人日记与未来行程均留在站点外。公开仓库的分支也可被读取。

### 新增摄影

1. 在站点外筛选照片，检查人物、车牌、票据、住所和反射画面。只放入已去除元数据的 WebP 展示图和缩略图，按 `assets/personal/编号.webp` 和 `t编号.webp` 命名。
2. 在 `album-data.js` 中按日期登记编号、旅行、目的地和封面。沿途照片可用空地点和 locality，与旅行关联。它们不会增加到访地点数。
3. 运行 `node photo-ratios.mjs` 重新生成构图比例，再运行 `node check.mjs --public`。检查待提交的文件清单，确认没有额外照片或备份。自动检查无法判断画面中的隐私。
4. 在时间轴的摄影集里按年份跳转，点击照片收起或恢复控件。左右键或轻扫切换，Home 和 End 跳到首尾。

评分、日记、重访和愿望保存在当前浏览器的 localStorage，网站不发送这些内容。浏览器存储与导出的 JSON 均未加密。相同域名下的其他脚本可能读取该存储。建议在私有的独立本地地址记录敏感内容。更换浏览器、网址或文件路径前，通过设置导出备份。导入会替换本机补充记录。备份不包含网站内置的基础数据，请另行保管源文件。

## 资源

- 个人摄影由作者拍摄，保留权利。Wikimedia Commons 配图的逐图作者、来源和许可见 `assets/credits.js` 与网站地图右下角的来源说明。备用图片来自 [Wikimedia Commons](https://commons.wikimedia.org/)，经缩放及 WebP 转码，展示时可能裁切。保留每张图原有许可及署名。其余地点使用分类图标。
- 地形图由 [Natural Earth](https://www.naturalearthdata.com/) 的 1:10m 海岸、湖泊、河流和边界数据与 [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) 合成。使用 Web Mercator 投影、分层设色与地形晕渲，仅用于旅行回顾。
- UK terrain © Environment Agency copyright and/or database right 2015. All rights reserved. Europe terrain produced using Copernicus data and information funded by the European Union – EU-DEM layers. Norway © Kartverket. Global GMTED2010 and SRTM courtesy of the U.S. Geological Survey. ETOPO1 courtesy of NOAA.
- Leaflet、Lucide、Manrope 和 Newsreader 均随站点提供。许可文件位于 `assets/*-LICENSE.txt`。
