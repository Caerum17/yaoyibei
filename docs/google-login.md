# 开通 Google 登录（手把手）

代码已经写好。要让「用 Google 登录」按钮真正能用，需要你在 **Google** 和 **Supabase** 两个后台各点几下，大约 10 分钟。全程不用写代码。

> 做完之前，网站照常能用；只是点「用 Google 登录」会提示登录没成功。

---

## 第 1 步：在 Google 后台建一个「登录应用」

1. 打开 <https://console.cloud.google.com/>，用你的 Google 账号登录。
2. 左上角项目选择框 → **新建项目**，名字填 `yaoyibei`，点 **创建**，然后切换到这个项目。
3. 左上角菜单 ☰ → **API 和服务** → **OAuth 同意屏幕**（新版叫 **Google Auth Platform**）→ 点 **开始**：
   - 应用名称：`摇一杯`
   - 用户支持电子邮件：选你自己的邮箱
   - 受众群体（Audience）：选 **外部（External）**
   - 联系信息：填你自己的邮箱
   - 勾选同意条款 → **创建**
4. 左边点 **目标对象（Audience）** → **测试用户** → **添加用户**，填你自己的 Gmail（朋友的也可以加，最多 100 个）→ 保存。
   - 测试阶段只有加进去的人能登录。等 PR 合并上线后，再做下面的「第 4 步：发布应用」，所有人就都能登录了。
5. 左边点 **客户端（Clients）** → **创建客户端**：
   - 应用类型：**Web 应用**
   - 名称：`yaoyibei web`
   - **已获授权的 JavaScript 来源**，点「添加 URI」加两条：
     - `https://drink.caerum.top`
     - `https://caerum17.github.io`
   - **已获授权的重定向 URI**，加一条（注意一个字都不能错）：
     - `https://ctbzixfcdxqmldoalztd.supabase.co/auth/v1/callback`
   - 点 **创建**。
6. 弹窗里会显示 **客户端 ID** 和 **客户端密钥**。**现在就复制下来**（或点「下载 JSON」），密钥以后可能看不到第二次。

## 第 2 步：在 Supabase 里打开 Google 登录

1. 打开 <https://supabase.com/dashboard>，进入摇一杯的项目。
2. 左边 **Authentication** → **Sign In / Providers**（有的版本叫 Providers）。
3. 在列表里找到 **Google**，点开：
   - 打开 **Enable Sign in with Google**
   - **Client IDs**：粘贴第 1 步的客户端 ID
   - **Client Secret (for OAuth)**：粘贴客户端密钥
   - 点 **Save**。
4. 还是这个页面，往上找到 **User Signups** 区域：
   - 确认 **Allow anonymous sign-ins** 是打开的（原来就开着，别关）
   - 打开 **Allow manual linking**（这样现有的酒柜能直接升级成 Google 账号，不会丢）
   - 点 **Save changes**。
5. 左边 **Authentication** → **URL Configuration**：
   - **Site URL** 改成：`https://drink.caerum.top`
   - **Redirect URLs** 点 **Add URL**，加两条：
     - `https://drink.caerum.top/**`
     - `https://caerum17.github.io/yaoyibei/**`
   - 保存。

## 第 3 步：试一下

1. 手机打开 <https://drink.caerum.top> → **酒柜** 页 → 最上面 **用 Google 登录**。
2. 选你的 Google 账号。Google 页面上会写「继续前往 ctbzixfcdxqmldoalztd.supabase.co」，这是正常的（换成自己的域名需要 Supabase 付费版）。
3. 回到网站后，顶部会显示「已登录：你的邮箱」，下面是你的家庭酒柜。
4. 换一台手机或电脑，同样点「用 Google 登录」，酒柜就会出现。

---

## 第 4 步（合并上线后）：发布应用，让所有人都能登录

1. Google 后台左边 **品牌塑造（Branding）**：
   - 应用首页：`https://drink.caerum.top`
   - 应用隐私权政策链接：`https://drink.caerum.top/privacy.html`
   - 已获授权的网域：添加 `caerum.top`
   - 保存。
2. 左边 **目标对象（Audience）** → **发布应用** → 确认。我们只用邮箱和名字，Google 不需要审核。

## 登录后会发生什么

- **这台手机原来的酒柜不会丢**：第一次登录时，现在的酒柜直接变成账号里的酒柜。
- **原来就在家庭共享里**：账号也自动加入这个家庭，邀请码照常用，室友不用登录也能继续共享。
- **在新手机上登录**：自动取回账号里的酒柜（新手机上原来的酒柜会先在本机留一份备份）。
- **退出登录**：这台手机保留一份当前酒柜，但不再同步。
- **旧网址 caerum17.github.io/yaoyibei**：
  - 没存过东西的人直接跳到 drink.caerum.top（分享二维码也照常打开对应配方）；
  - 存过酒柜但没登录的人，会看到「网站搬家啦」提示，点「用 Google 登录」后酒柜和登录状态一起带到新网址；
  - 已登录的人自动带着登录状态跳过去。
