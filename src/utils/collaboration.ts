// 协同编辑核心模块
// 实现操作的二进制编码和WebSocket通信

// 操作类型定义
export enum OperationType {
    UPDATE_CELL = 0,
    ADD_RECORD = 1,
    DELETE_RECORD = 2,
    UPDATE_FIELD = 3,
    ADD_FIELD = 4,
    DELETE_FIELD = 5,
    REORDER_FIELDS = 6,
    REORDER_RECORDS = 7
}

// 操作接口
export interface Operation {
    id: string;
    type: OperationType;
    timestamp: number;
    userId: string;
    data: any;
}

// 二进制编码器
export class BinaryEncoder {
    // 编码操作为二进制数据
    static encode(operation: Operation): Uint8Array {
        // 计算所需的字节长度
        const idLength = operation.id.length;
        const dataString = JSON.stringify(operation.data);
        const dataLength = dataString.length;
        const userIdLength = operation.userId.length;

        // 总长度: 操作类型(1) + 时间戳(8) + id长度(2) + id(可变) + userid长度(2) + userid(可变) + 数据长度(4) + 数据(可变)
        const totalLength = 1 + 8 + 2 + idLength + 2 + userIdLength + 4 + dataLength;

        const buffer = new ArrayBuffer(totalLength);
        const view = new DataView(buffer);
        let offset = 0;

        // 编码操作类型
        view.setUint8(offset, operation.type);
        offset += 1;

        // 编码时间戳
        view.setBigUint64(offset, BigInt(operation.timestamp), false);
        offset += 8;

        // 编码ID长度和ID
        view.setUint16(offset, idLength, false);
        offset += 2;
        for (let i = 0; i < idLength; i++) {
            view.setUint8(offset, operation.id.charCodeAt(i));
            offset += 1;
        }

        // 编码用户ID长度和用户ID
        view.setUint16(offset, userIdLength, false);
        offset += 2;
        for (let i = 0; i < userIdLength; i++) {
            view.setUint8(offset, operation.userId.charCodeAt(i));
            offset += 1;
        }

        // 编码数据长度和数据
        view.setUint32(offset, dataLength, false);
        offset += 4;
        for (let i = 0; i < dataLength; i++) {
            view.setUint8(offset, dataString.charCodeAt(i));
            offset += 1;
        }

        return new Uint8Array(buffer);
    }

    // 解码二进制数据为操作
    static decode(data: Uint8Array): Operation {
        const view = new DataView(data.buffer);
        let offset = 0;

        // 解码操作类型
        const type = view.getUint8(offset);
        offset += 1;

        // 解码时间戳
        const timestamp = Number(view.getBigUint64(offset, false));
        offset += 8;

        // 解码ID
        const idLength = view.getUint16(offset, false);
        offset += 2;
        let id = '';
        for (let i = 0; i < idLength; i++) {
            id += String.fromCharCode(view.getUint8(offset));
            offset += 1;
        }

        // 解码用户ID
        const userIdLength = view.getUint16(offset, false);
        offset += 2;
        let userId = '';
        for (let i = 0; i < userIdLength; i++) {
            userId += String.fromCharCode(view.getUint8(offset));
            offset += 1;
        }

        // 解码数据
        const dataLength = view.getUint32(offset, false);
        offset += 4;
        let dataString = '';
        for (let i = 0; i < dataLength; i++) {
            dataString += String.fromCharCode(view.getUint8(offset));
            offset += 1;
        }
        const data = JSON.parse(dataString);

        return {
            id,
            type: type as OperationType,
            timestamp,
            userId,
            data
        };
    }
}

// WebSocket客户端
export class CollaborationClient {
    private socket: WebSocket | null = null;
    private url: string;
    private userId: string;
    private operationHandlers: ((operation: Operation) => void)[] = [];
    private reconnectAttempts = 0;
    private maxReconnectAttempts = 5;
    private reconnectDelay = 1000;

    constructor(url: string, userId: string) {
        this.url = url;
        this.userId = userId;
    }

    // 连接到服务器
    connect(): Promise<boolean> {
        return new Promise((resolve) => {
            try {
                this.socket = new WebSocket(this.url);

                this.socket.onopen = () => {
                    console.log('WebSocket connected');
                    this.reconnectAttempts = 0;
                    resolve(true);
                };

                this.socket.onmessage = (event) => {
                    if (event.data instanceof Blob) {
                        event.data.arrayBuffer().then((buffer) => {
                            const operation = BinaryEncoder.decode(new Uint8Array(buffer));
                            this.handleOperation(operation);
                        });
                    }
                };

                this.socket.onerror = (error) => {
                    console.error('WebSocket error:', error);
                    resolve(false);
                };

                this.socket.onclose = () => {
                    console.log('WebSocket closed');
                    this.attemptReconnect();
                };
            } catch (error) {
                console.error('Failed to connect WebSocket:', error);
                resolve(false);
            }
        });
    }

    // 尝试重连
    private attemptReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            setTimeout(() => {
                console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
                this.connect();
            }, this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1));
        } else {
            console.error('Max reconnect attempts reached');
        }
    }

    // 发送操作
    sendOperation(operation: Operation): boolean {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            const encoded = BinaryEncoder.encode(operation);
            this.socket.send(encoded);
            return true;
        }
        console.error('WebSocket not connected');
        return false;
    }

    // 注册操作处理器
    onOperation(handler: (operation: Operation) => void) {
        this.operationHandlers.push(handler);
    }

    // 处理接收到的操作
    private handleOperation(operation: Operation) {
        // 过滤掉自己发送的操作
        if (operation.userId === this.userId) {
            return;
        }

        this.operationHandlers.forEach(handler => {
            try {
                handler(operation);
            } catch (error) {
                console.error('Error handling operation:', error);
            }
        });
    }

    // 断开连接
    disconnect() {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
    }

    // 检查连接状态
    isConnected(): boolean {
        return this.socket !== null && this.socket.readyState === WebSocket.OPEN;
    }
}

// 操作管理器
export class OperationManager {
    private operations: Operation[] = [];
    private collaborationClient: CollaborationClient;
    private userId: string;

    constructor(url: string, userId: string) {
        this.userId = userId;
        this.collaborationClient = new CollaborationClient(url, userId);

        // 注册操作处理器
        this.collaborationClient.onOperation((operation) => {
            this.applyOperation(operation);
        });
    }

    // 连接到服务器
    async connect(): Promise<boolean> {
        return this.collaborationClient.connect();
    }

    // 创建并发送操作
    createAndSendOperation(type: OperationType, data: any): Operation {
        const operation: Operation = {
            id: this.generateOperationId(),
            type,
            timestamp: Date.now(),
            userId: this.userId,
            data
        };

        // 本地应用操作
        this.applyOperation(operation);

        // 发送到服务器
        this.collaborationClient.sendOperation(operation);

        // 记录操作
        this.operations.push(operation);

        return operation;
    }

    // 应用操作
    applyOperation(operation: Operation) {
        // 这里需要根据操作类型应用到具体的表格数据
        // 实际应用中需要调用对应的store方法
        console.log('Applying operation:', operation);
    }

    // 生成操作ID
    private generateOperationId(): string {
        return `${this.userId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    // 断开连接
    disconnect() {
        this.collaborationClient.disconnect();
    }
}