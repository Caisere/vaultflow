import { createApp } from "./app";

function serverStartUp(): void {
  const app = createApp();

  app.listen("5500", () => {
    console.log("Server is now running on PORT http://localhost:5500");
  });
}

serverStartUp();
