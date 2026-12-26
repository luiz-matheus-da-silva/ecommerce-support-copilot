import { createDomainAgent } from './createDomainAgent.ts';
import { createGetOrderStatusTool } from '../tools/getOrderStatusTool.ts';
import { createSearchProductsTool } from '../tools/searchProductsTool.ts';
import { createRequestReturnTool } from '../tools/requestReturnTool.ts';
import type { ToolCallingPort } from '../ports/ToolCallingPort.ts';
import type { OrderLookupPort } from '../ports/OrderLookupPort.ts';
import type { ProductSearchPort } from '../ports/ProductSearchPort.ts';
import type { ReturnRequestPort } from '../ports/ReturnRequestPort.ts';

// What makes each specialist different: its tools (and its prompt, chosen by
// domain name). Each factory asks only for the ports it actually uses.
export const createOrdersAgent = (llm: ToolCallingPort, orders: OrderLookupPort) =>
  createDomainAgent('orders', llm, [createGetOrderStatusTool(orders)]);

export const createCatalogAgent = (llm: ToolCallingPort, products: ProductSearchPort) =>
  createDomainAgent('catalog', llm, [createSearchProductsTool(products)]);

export const createReturnsAgent = (llm: ToolCallingPort, orders: OrderLookupPort, returns: ReturnRequestPort) =>
  createDomainAgent('returns', llm, [createGetOrderStatusTool(orders), createRequestReturnTool(orders, returns)]);

export const createGeneralAgent = (llm: ToolCallingPort) => createDomainAgent('general', llm, []);
