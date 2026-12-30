import app from './app.js';

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 3000);

app.listen(PORT, HOST, () => {
  console.log(`The Cine Haven (USER) server running at http://${HOST}:${PORT}`);
  console.log(`Linked Admin Portal URL: ${process.env.ADMIN_URL || 'http://localhost:3001'}`);
});
