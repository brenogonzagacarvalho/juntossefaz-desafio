import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      timestamp: new Date().toISOString(),
      message: `API pronta em http://localhost:${env.port}`,
      paymentMode: env.paymentMode,
      docs: `http://localhost:${env.port}/api-docs`,
    })
  );
});
