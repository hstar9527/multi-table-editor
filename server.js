// WebSocket服务器
// 处理协同编辑的操作转发

const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 8080 });
const clients = new Set();

console.log("WebSocket server started on port 8080");

wss.on("connection", (ws) => {
  console.log("New client connected");
  clients.add(ws);

  // 接收消息
  ws.on("message", (message) => {
    try {
      // 广播给所有其他客户端
      clients.forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });
    } catch (error) {
      console.error("Error handling message:", error);
    }
  });

  // 连接关闭
  ws.on("close", () => {
    console.log("Client disconnected");
    clients.delete(ws);
  });

  // 错误处理
  ws.on("error", (error) => {
    console.error("WebSocket error:", error);
  });
});

// 处理服务器错误
wss.on("error", (error) => {
  console.error("WebSocket server error:", error);
});

// 优雅关闭
process.on("SIGINT", () => {
  console.log("Shutting down WebSocket server...");
  wss.close(() => {
    console.log("WebSocket server closed");
    process.exit(0);
  });
});
