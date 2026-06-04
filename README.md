# 商家快速取片 H5

商家在电脑上传 30MB 以下照片或视频，系统生成客户扫码链接。客户扫码后进入 H5 页面，可预览图片/视频并下载文件。文件默认 24 小时后自动清理。

## 本地 Windows 快速启动

1. 安装 Node.js 18 或更高版本。
2. 在项目目录运行：

```powershell
npm.cmd install
npm.cmd start
```

3. 商家后台地址：

```text
http://localhost:3000/admin
```

4. 局域网扫码：

商家电脑和客户手机需要连接同一个 Wi-Fi。把 `localhost` 换成商家电脑的局域网 IP，例如：

```text
http://192.168.1.23:3000/admin
```

如果手机打不开，请检查 Windows 防火墙是否允许 Node.js 或 3000 端口访问。

## 云服务器部署

1. 上传项目到服务器。
2. 安装依赖并启动：

```bash
npm install
PORT=3000 npm start
```

3. 在云服务器安全组/防火墙放行 3000 端口，或用 Nginx 反向代理到域名。
4. 商家访问：

```text
https://你的域名/admin
```

## 功能入口

- `/admin`：商家上传后台
- `/f/:id`：客户扫码下载页
- `/api/upload`：上传接口
- `/api/files`：最近文件列表
- `/api/file/:id/download`：下载接口

## 数据目录

- `uploads/`：保存上传的照片和视频
- `data/files.json`：保存文件元数据

清理逻辑会在服务启动、读取列表、读取客户页和下载时删除超过 24 小时的文件。

## 测试

```powershell
npm.cmd test
```
