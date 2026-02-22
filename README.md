# 数字求和消除 (SumStack)

一款基于 React 和 Tailwind CSS 开发的数学益智消除游戏。

## 游戏特性
- **两种模式**：经典模式与计时模式。
- **响应式设计**：完美适配手机与电脑端。
- **流畅动画**：使用 `motion` 实现丝滑的方块下落与消除效果。

## 本地开发

1. 安装依赖：
   ```bash
   npm install
   ```

2. 启动开发服务器：
   ```bash
   npm run dev
   ```

## 部署到 Vercel

本项目已配置好 Vercel 部署环境。

### 步骤：
1. **上传到 GitHub**：
   - 在 GitHub 上创建一个新仓库。
   - 将本地代码推送到该仓库：
     ```bash
     git init
     git add .
     git commit -m "Initial commit"
     git remote add origin <你的仓库地址>
     git branch -M main
     git push -u origin main
     ```

2. **在 Vercel 中导入**：
   - 登录 [Vercel](https://vercel.com)。
   - 点击 "Add New" -> "Project"。
   - 选择你刚才上传的 GitHub 仓库。
   - Vercel 会自动识别 Vite 项目：
     - **Framework Preset**: Vite
     - **Build Command**: `npm run build`
     - **Output Directory**: `dist`
   - 点击 "Deploy"。

3. **环境变量**：
   - 如果你在游戏中使用了 Gemini API，请在 Vercel 的项目设置中添加 `GEMINI_API_KEY` 环境变量。

## 技术栈
- React 19
- Tailwind CSS 4
- Framer Motion (Motion)
- Lucide React (图标)
- Vite
