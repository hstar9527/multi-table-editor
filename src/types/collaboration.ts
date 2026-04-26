// 协同编辑相关类型定义

import { OperationType } from '@/utils/collaboration'

// 操作接口
export interface Operation {
    id: string;
    type: OperationType;
    timestamp: number;
    userId: string;
    data: any;
}

// 操作数据类型
export interface UpdateCellData {
    recordId: string;
    fieldId: string;
    value: any;
}

export interface AddRecordData {
    record: any;
}

export interface DeleteRecordData {
    recordId: string;
}

export interface UpdateFieldData {
    fieldId: string;
    updates: any;
}

export interface AddFieldData {
    field: any;
}

export interface DeleteFieldData {
    fieldId: string;
}

export interface ReorderFieldsData {
    fromIndex: number;
    toIndex: number;
}

export interface ReorderRecordsData {
    fromIndex: number;
    toIndex: number;
}
// 协同编辑相关类型定义

import { OperationType } from '@/utils/collaboration'

// 操作接口
export interface Operation {
    id: string;
    type: OperationType;
    timestamp: number;
    userId: string;
    data: any;
}

// 操作数据类型
export interface UpdateCellData {
    recordId: string;
    fieldId: string;
    value: any;
}

export interface AddRecordData {
    record: any;
}

export interface DeleteRecordData {
    recordId: string;
}

export interface UpdateFieldData {
    fieldId: string;
    updates: any;
}

export interface AddFieldData {
    field: any;
}

export interface DeleteFieldData {
    fieldId: string;
}

export interface ReorderFieldsData {
    fromIndex: number;
    toIndex: number;
}

export interface ReorderRecordsData {
    fromIndex: number;
    toIndex: number;
}