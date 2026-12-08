import { HttpException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

/// Sends a request to biodata-service and turns its RpcException
/// ({ status, message }) back into the matching HTTP error.
export async function sendToService<T = unknown>(
  client: ClientProxy,
  pattern: string,
  payload: unknown,
): Promise<T> {
  try {
    return await firstValueFrom(client.send<T>(pattern, payload));
  } catch (err) {
    const rpcError = err as { status?: unknown; message?: unknown };
    const status = typeof rpcError?.status === 'number' ? rpcError.status : 500;
    const message =
      typeof rpcError?.message === 'string'
        ? rpcError.message
        : 'Something went wrong. Please try again.';
    throw new HttpException(message, status);
  }
}
