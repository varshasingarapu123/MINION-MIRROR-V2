import { onShutdown, type Config } from '@netlify/server';
import { closeAllLiveActors, createApiApp } from '../../server/app.ts';

const app = createApiApp();
const port = Number(process.env.PORT) || 3000;

const server = app.listen(port, () => {
  console.log(`MINION MIRROR Netlify Server listening on port ${port}`);
});

onShutdown(async ({ drained }) => {
  await drained;
  closeAllLiveActors('Netlify Server instance shutting down.');
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
});

export const config: Config = {
  path: ['/api/*'],
};
