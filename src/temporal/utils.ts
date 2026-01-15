/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";

import type { OperationResponse } from "@/temporal/types";

export const processWorkflowError = (
  error: unknown,
  errMsg: string
): OperationResponse<any> => {
  console.error(`${errMsg}:`, error);
  const message = error instanceof Error ? error.message : errMsg;
  return {
    error: message,
    status: 500,
    data: null,
  };
}

export const operationResultToError = (
  operationResult: OperationResponse<any>
) => {
  return new Error(operationResult.error ?? "Unknown error");
}

export const operationErrorToProps = (
  operationResult: OperationResponse<any>
) => {
  return {
    error: {
      status: operationResult.status ?? 500,
      message: operationResult.error ?? "Unknown error",
    },
  };
}

export const operationErrorToJsonResponse =(
  operationResult: OperationResponse<any>
) => {
  return NextResponse.json(
    { error: operationResult.error ?? "Unknown error" },
    { status: operationResult.status },
  );
}
