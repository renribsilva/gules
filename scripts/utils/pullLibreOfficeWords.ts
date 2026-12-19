import fs from "node:fs";
import https from "node:https";

export async function pullLibreOfficeWords(
  url: string,
  dest: string,
): Promise<void> {
  const file = fs.createWriteStream(dest);

  return new Promise((resolve, reject) => {
    https
      .get(url, (response) => {
        response.pipe(file);

        file.on("finish", () => {
          file.close((error) => (error ? reject(error) : resolve()));
        });
      })
      .on("error", (error) => {
        fs.unlink(dest, () => reject(error));
      });
  });
}
