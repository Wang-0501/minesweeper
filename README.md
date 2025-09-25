# 扫雷网页应用

一个纯前端实现的扫雷游戏（HTML/CSS/JS），支持桌面与移动端交互，含自定义难度与本地最佳用时记录。

功能特性
- 难度选择：初级/中级/高级，以及自定义行×列与雷数
- 首次点击安全：首点及其八邻域不布雷
- 计时与最佳用时：按难度记录到浏览器本地（localStorage）
- 旗子与剩余雷数：显示总雷数、已插旗、剩余雷数
- 交互方式：
  - 鼠标/触屏：左键/点按翻开；右键/长按插旗；中键数字格连开
  - 键盘：方向键/WASD移动；空格翻开；F 插旗；Enter 连开

目录结构
- `index.html`：页面入口
- `styles.css`：样式
- `script.js`：游戏逻辑

本地预览
1) 在项目根目录运行：
   python3 -m http.server 8080
2) 浏览器打开：
   http://localhost:8080

部署到 GitHub Pages
仓库信息：用户名 Wang-0501，仓库名 minesweeper。

使用发布脚本（推荐）
- 使用 https：
  bash publish.sh https
- 或使用 ssh（需已配置 SSH keys）：
  bash publish.sh ssh

脚本动作
- 初始化 git（如尚未初始化）
- 绑定远程 origin 到 https://github.com/Wang-0501/minesweeper.git 或 git@github.com:Wang-0501/minesweeper.git
- 推送到 main 分支
- 输出访问地址 https://Wang-0501.github.io/minesweeper/

注意
- 如第一次提交提示未设置 Git 用户信息，按提示运行：
  git config --global user.name "你的名字"
  git config --global user.email "你的邮箱"
  之后重新运行发布脚本。

许可
本项目未附加许可文件。如需开源发布，请自行添加 LICENSE。

