import { createDomainAgent } from './createDomainAgent.ts';
import { createGetOrderStatusTool } from '../tools/getOrderStatusTool.ts';
import { createSearchProductsTool } from '../tools/searchProductsTool.ts';
import { createRequestReturnTool } from '../tools/requestReturnTool.ts';
import type { ToolCallingPort } from '../ports/ToolCallingPort.ts';
import type { OrderLookupPort } from '../ports/OrderLookupPort.ts';
import type { ProductSearchPort } from '../ports/ProductSearchPort.ts';
import type { ReturnRequestPort } from '../../returns/ports/ReturnRequestPort.ts';

// What makes each specialist different: its tools (and its prompt, chosen by
// domain name). Each factory asks only for the ports it actually uses.
export const createOrdersAgent = (llm: ToolCallingPort, orders: OrderLookupPort, returns: ReturnRequestPort) =>
  createDomainAgent('orders', llm, [createGetOrderStatusTool(orders, returns)]);

export const createCatalogAgent = (llm: ToolCallingPort, products: ProductSearchPort) =>
  createDomainAgent('catalog', llm, [createSearchProductsTool(products)]);

export const createReturnsAgent = (
  llm: ToolCallingPort,
  orders: OrderLookupPort,
  returns: ReturnRequestPort,
  autoApproveLimitCents = 0,
) =>
  createDomainAgent('returns', llm, [
    createGetOrderStatusTool(orders, returns),
    createRequestReturnTool(orders, returns, autoApproveLimitCents),
  ]);

export const createGeneralAgent = (llm: ToolCallingPort) => createDomainAgent('general', llm, []);
