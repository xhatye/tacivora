export default {
  plugins: [{
    name: 'local-preview-routing',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        if (url.pathname === '/demo') {
          res.statusCode = 302;
          res.setHeader('Location', '/demo/' + url.search);
          res.end();
          return;
        }
        next();
      });
    }
  }]
};
