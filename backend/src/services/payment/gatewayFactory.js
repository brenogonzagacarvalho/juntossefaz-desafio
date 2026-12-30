import { env } from '../../config/env.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { simulationGateway } from './simulationGateway.js';

/**
 * Factory responsável por isolar a escolha do provedor de pagamento.
 *
 * No modo "simulation" (padrão), utiliza um gateway simulado local que reproduz
 * o ciclo completo de uma cobrança real (status pendente -> webhook assinado).
 *
 * Quando houver credenciais válidas de Sandbox/Staging (Juntos Se Faz ou Pagsmile),
 * basta implementar o adapter correspondente e configurar PAYMENT_MODE=sandbox no .env.
 */
export function getPaymentGateway() {
  if (env.paymentMode === 'simulation') {
    return simulationGateway;
  }

  if (!env.paymentGatewayBaseUrl || !env.paymentGatewayApiKey) {
    throw new AppError(
      503,
      'PAYMENT_GATEWAY_NOT_CONFIGURED',
      'Modo sandbox ativo sem credenciais configuradas. Defina PAYMENT_GATEWAY_BASE_URL e PAYMENT_GATEWAY_API_KEY no .env ou utilize PAYMENT_MODE=simulation.'
    );
  }

  throw new AppError(
    501,
    'SANDBOX_ADAPTER_PENDING',
    `Adapter de sandbox para "${env.paymentGatewayProvider}" ainda não habilitado neste ambiente. Use PAYMENT_MODE=simulation.`
  );
}
