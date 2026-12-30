# Catálogo digital + WhatsApp organizado — Desafio JuntosSeFaz

Loja de um serviço digital com checkout e pagamento simulado, criada para o desafio técnico de Desenvolvedor Full Stack Júnior.

## Tecnologias
- Frontend: Vue 3 + TypeScript + Vite
- Backend: Node.js + Express
- Banco: SQLite usando o módulo nativo `node:sqlite` (Node 22+)

## Como rodar
Pré-requisito: Node.js 22 ou superior.

```bash
npm --prefix backend install
npm --prefix frontend install
```

Terminal 1:
```bash
npm --prefix backend run dev
```

Terminal 2:
```bash
npm --prefix frontend run dev
```

Abra o endereço mostrado pelo Vite (normalmente http://localhost:5173).

## Testes
```bash
npm --prefix backend test
```

## API
| Método | Rota | Descrição |
|---|---|---|
| GET | `/products` | Lista o serviço disponível |
| POST | `/orders` | Cria pedido `pending`; o preço é calculado no backend |
| POST | `/orders/:id/pay` | Processa o pagamento simulado |
| GET | `/orders/:id` | Consulta o status do pedido |

Exemplo de criação:
```json
{"customerName":"Cliente Teste","customerEmail":"cliente@teste.com","customerPhone":"85999999999","productId":1}
```

Para demonstrar os estados, envie em `/pay`: `{"outcome":"paid"}`, `{"outcome":"failed"}` ou `{"outcome":"canceled"}`.

## Pagamento
Não foram usadas credenciais reais. O pagamento é uma **simulação identificada**, conforme permitido quando o sandbox não está acessível. A integração real deve ficar isolada no backend, lendo a chave de variável de ambiente (veja `backend/.env.example`), nunca no frontend.

## Decisões
- SQLite evita instalação extra para quem avalia e persiste produtos e pedidos.
- O frontend nunca envia o preço; o backend busca o valor pelo `productId`, evitando adulteração.
- O escopo foi mantido pequeno para entregar o fluxo completo: produto → checkout → pagamento → consulta de status.

## Uso de IA
Este projeto foi desenvolvido com apoio de IA (Muse), conforme permitido no edital. A IA ajudou no planejamento da arquitetura, na estrutura inicial e na revisão do código. Todas as decisões de escopo, stack e fluxo foram revisadas por mim, e sei explicar cada parte do código entregue.
