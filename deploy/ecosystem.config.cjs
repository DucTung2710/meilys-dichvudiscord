module.exports = {
  apps: [
    {
      name: "meilys-web",
      script: "dist/web/index.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        WEB_UI: "react",
      },
    },
    {
      name: "meilys-multi",
      script: "dist/multi/index.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
