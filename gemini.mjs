import * as http from "http"
import * as fs from "fs"

http.createServer((request, response) => {
    if (request.socket.remoteAddress === "::ffff:127.0.0.1" || request.socket.remoteAddress === "::1") {
        const responseContent = /**@type {string}*/(request.url).slice(1)

        if (fs.existsSync(responseContent)) {
            let contentType

            if (responseContent[responseContent.length - 1] === "m") {
                contentType = "html"
            } else {
                contentType = "javascript"
            }

            response.setHeader("content-type", `text/${contentType}`).end(fs.readFileSync(responseContent))
        } else {
            response.end()
        }
    }
}).listen(
    80,
    () => {
        console.log("http://localhost/gemini.htm")
    }
)