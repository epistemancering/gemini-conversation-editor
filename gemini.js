const requestForm = /**@type {HTMLFormElement}*/(document.body.querySelector("#request"))
const requestFieldset = /**@type {HTMLFieldSetElement}*/(requestForm.querySelector("fieldset"))
const modelSelect = /**@type {HTMLSelectElement}*/(requestFieldset.querySelector("select"))
const keyDialog = /**@type {HTMLDialogElement}*/(document.body.querySelector("dialog"))
const keyForm = /**@type {HTMLFormElement}*/(keyDialog.querySelector("form"))
const keyFieldset = /**@type {HTMLFieldSetElement}*/(keyForm.querySelector("fieldset"))
const keyInput = /**@type {HTMLInputElement}*/(keyFieldset.querySelector("input"))
const forgetButton = /**@type {HTMLButtonElement}*/(keyFieldset.querySelector("#forget"))
const invalidP = /**@type {HTMLParagraphElement}*/(keyDialog.querySelector("#invalid"))

const /**
    @type {{
        [key: string]: {
            thinkingConfig?: {},
            responseModalities?: string[]
        }
    }}
*/ googleModels = {}

const downloadModels = async () => {
    keyFieldset.disabled = true
    const downloadModels = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${localStorage.google}&pageSize=1000`)
    keyFieldset.disabled = false

    if (downloadModels.ok) {
        const modelOption = modelSelect.value

        modelSelect.innerHTML = /**@type {{ name: string, description: string, supportedGenerationMethods: string[], thinking: true }[]}*/((await downloadModels.json()).models).filter((model) => {
            return model.supportedGenerationMethods.includes("generateContent")
        }).map((model) => {
            const modelName = model.name.slice(7)
            let thinkingConfig, responseModalities

            if (model.thinking) {
                thinkingConfig = { includeThoughts: true }
            } else if (modelName === "gemini-2.5-flash-preview-tts") {
                responseModalities = ["audio"]
            } else if (model.name.endsWith("-image-generation")) {
                responseModalities = ["text", "image"]
            }

            let optionTitle

            if (model.description) {
                optionTitle = `title = "${model.description}"`
            } else {
                optionTitle = ""
            }

            googleModels[modelName] = { thinkingConfig, responseModalities }
            return `<option ${optionTitle}>${modelName}</option>`
        }).join("")

        if (modelOption) {
            modelSelect.value = modelOption
        } else {
            modelSelect.value = "gemini-2.5-pro"
        }

        forgetButton.style.display = ""
        return true
    }

    invalidP.innerHTML = "invalid key"
    keyDialog.showModal()
    keyInput.focus()
    delete localStorage.google
}

if (localStorage.google) {
    downloadModels()
    keyInput.value = localStorage.google
} else {
    keyDialog.showModal()
    keyInput.focus()
}

const conversationUl = /**@type {HTMLUListElement}*/(requestFieldset.querySelector("ul"))
/**@typedef {{ type: string, parts: ArrayBuffer | string, role: string }} conversationContent*/
const /**@type {conversationContent[]}*/ conversationContent = []

const textareaHeight = (/**@type {HTMLTextAreaElement}*/ textarea) => {
    conversationUl.style.height = `${conversationUl.scrollHeight}px`
    textarea.style.height = "auto"
    textarea.style.height = `${textarea.scrollHeight}px`
    conversationUl.style.height = "auto"
}

const insertContent = (/**@type {conversationContent}*/ content, /**@type {string}*/ src) => {
    let modelChecked, userChecked

    if (content.role === "model") {
        modelChecked = "checked"
        userChecked = ""
    } else {
        modelChecked = ""
        userChecked = "checked"
    }

    const textType = content.type === "text"
    let liContent

    if (textType) {
        liContent = `<textarea id = "textarea-${conversationContent.length}" style = "width: 100%; resize: none" aria-label = "text">${content.parts}</textarea>`
    } else {
        let labelContent

        if (content.type === "file") {
            labelContent = ""
        } else if (content.type === "image/png") {
            labelContent = `<img style = "max-width: 100%" src = "${src}">`
        } else {
            labelContent = `<audio style = "width: 100%" controls ${src}></audio>`
        }

        liContent = `<label style = "padding: 5px 4px; display: flex; flex-direction: column">
            <input id = "file-${conversationContent.length}" type = "file" accept = "image/*, audio/*, video/*, application/pdf">
            <div id = "div-${conversationContent.length}">
                ${labelContent}
            </div>
        </label>`
    }

    conversationUl.insertAdjacentHTML(
        "beforeend",
        `<li id = "li-${conversationContent.length}" style = "list-style: none">
            <label><input id = "radio-${conversationContent.length}-model" type = "radio" ${modelChecked} name = "radio-${conversationContent.length}" value = "model">model</label> <label><input id = "radio-${conversationContent.length}-user" type = "radio" ${userChecked} name = "radio-${conversationContent.length}" value = "user">user</label> <button id = "delete-${conversationContent.length}" style = "height: 24px">delete</button>
            ${liContent}
        </li>`
    )

    const id = conversationContent.length
    conversationContent[id] = content

    if (textType) {
        const textarea = /**@type {HTMLTextAreaElement}*/(conversationUl.querySelector(`#textarea-${id}`))
        textareaHeight(textarea)

        textarea.oninput = () => {
            textareaHeight(textarea)
            conversationContent[id].parts = textarea.value
        }

        return { textarea, id }
    }
}

insertContent({ type: "text", parts: "", role: "user" })?.textarea.focus()
const howDiv = /**@type {HTMLDivElement}*/(keyDialog.querySelector("#how"))

;/**@type {HTMLButtonElement}*/(howDiv.querySelector("button")).onclick = () => {
    howDiv.innerHTML = `
        <p>This app is a custom client for Gemini and other Google AI models. It's designed to give you the greatest possible control of AI for everyday queries.</p>
        <h3>Prefilling</h3>
        <p>You can change the model's memory of the conversation to anything, including writing messages that it will believe it wrote on its own. A language model is an engine that predicts what comes next, so manipulating its memory of what came earlier is a powerful technique to steer its behavior. Use this technique liberally to keep yourself in control of what the model believes rather than the other way around.</p>
        <h3>Models</h3>
        <p>Different models have different capabilities. The list of models is downloaded from Google every time you load the app, which means you have immediate access to new releases. Google's flagship model as of this writing is gemini-2.5-pro, which can understand text, images, audio, video, and PDFs and can think, but can generate only text. If that model is overloaded, try gemini-2.5-flash. To generate images, use gemini-2.0-flash-preview-image-generation. For text to speech, use gemini-2.5-flash-preview-tts.</p>
        <h3>Temperature</h3>
        <p>Use 0 temperature for the most accurate and consistent responses. If you need the model to be more creative, try raising it, though note that it will make the model harder to predict and control.</p>
        <h3>History</h3>
        <p>This app doesn't store your conversation history. The more a model remembers about you, the easier you are to manipulate. If you need to save a conversation, copy it into a text file.</p>
        <h3>Privacy</h3>
        <p>This app doesn't communicate with any server except Google's AI service. It would be unwise to use this app for anything you wouldn't want shared with Google.</p>
        <h3>Source</h3>
        <p>The source code for this app is on <a href = "https://github.com/epistemancering/gemini-conversation-editor" target = "_blank">Github</a>. If you don't know whether to trust this app, ask a developer you trust to review its code.</p>
        <h3>Contact</h3>
        <p>This app is developed by Austin Henrie. You can reach me at <a href = "mailto:nitsua15@gmail.com">nitsua15@gmail.com</a>, though note that I didn't train the models or write the error messages: those are all from Google.</p>
        <p>version 1.0 (October 2025)</p>
    `
}

keyForm.onsubmit = async (/**@type {SubmitEvent}*/ event) => {
    event.preventDefault()
    forgetButton.style.display = "none"
    localStorage.google = keyInput.value

    if (await downloadModels()) {
        keyDialog.close()
        invalidP.innerHTML = ""
    } else {
        keyForm.reset()
    }
}

requestForm.onchange = async (/**@type {Event}*/ event) => {
    const changedId = /**@type {HTMLElement}*/(event.target).id.split("-")
    const changedContent = Number(changedId[1])

    if (changedId[0] === "textarea") {
        conversationContent[changedContent].parts = /**@type {HTMLTextAreaElement}*/(event.target).value
    } else {
        const changedInput = /**@type {HTMLInputElement}*/(event.target)

        if (changedId[0] === "radio") {
            conversationContent[changedContent].role = changedInput.value
        } else if (changedId[0] === "file") {
            const inputFile = /**@type {FileList}*/(changedInput.files)[0]
            const controlsSrc = `controls src = "${URL.createObjectURL(inputFile)}"`
            const fileDiv = /**@type {HTMLDivElement}*/(conversationUl.querySelector(`#div-${changedContent}`))

            if (inputFile.type === "application/pdf") {
                fileDiv.innerHTML = `<embed style = "width: 100%; aspect-ratio: 1" ${controlsSrc}>`
            } else {
                const fileType = inputFile.type.slice(0, inputFile.type.indexOf("/"))

                if (fileType === "image") {
                    fileDiv.innerHTML = `<img style = "max-width: 100%" ${controlsSrc}>`
                } else if (fileType === "audio") {
                    fileDiv.innerHTML = `<audio style = "width: 100%" ${controlsSrc}></audio>`
                } else {
                    fileDiv.innerHTML = `<video style = "max-width: 100%" ${controlsSrc}></video>`
                }
            }

            conversationContent[changedContent].type = inputFile.type
            conversationContent[changedContent].parts = await inputFile.arrayBuffer()
        }
    }
}

const errorP = /**@type {HTMLParagraphElement}*/(requestFieldset.querySelector("p"))
const thoughtTextarea = /**@type {HTMLTextAreaElement}*/(document.body.querySelector("#thought"))
const textDecoder = new TextDecoder

requestForm.onsubmit = async (/**@type {SubmitEvent}*/ event) => {
    event.preventDefault()

    if (event.submitter?.innerHTML === "delete") {
        const contentId = event.submitter.id.slice(7)
        conversationUl.querySelector(`#li-${contentId}`)?.remove()
        delete conversationContent[Number(contentId)]
    } else if (event.submitter?.innerHTML === "generate") {
        let responsePackets = thoughtTextarea.value = errorP.innerHTML = ""
        const formData = new FormData(requestForm)
        requestFieldset.disabled = true

        for (const content in conversationContent) {
            if (!conversationContent[content].parts) {
                conversationUl.querySelector(`#li-${content}`)?.remove()
                delete conversationContent[Number(content)]
            }
        }

        const modelOption = /**@type {string}*/(formData.get("select"))
        const /**@type {string[]}*/ googleFiles = []

        const contents = await Promise.all(conversationContent.filter(Boolean).map(async (content) => {
            let parts

            if (content.type === "text") {
                parts = { text: content.parts }
            } else {
                let googleFile = (await (await fetch(
                    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${localStorage.google}`,
                    {
                        method: "POST",
                        headers: { "content-type": content.type },
                        body: content.parts
                    }
                )).json()).file

                let fetchDelay = -1000

                while (googleFile.state === "PROCESSING") {
                    await new Promise((resolve) => {
                        setTimeout(resolve, fetchDelay)
                        fetchDelay += 1000
                    })

                    googleFile = await (await fetch(`${googleFile.uri}?key=${localStorage.google}`)).json()
                }

                parts = {
                    fileData: { fileUri: googleFile.uri }
                }

                googleFiles[googleFiles.length] = googleFile.uri
            }

            return { parts, role: content.role }
        }))

        if (contents[contents.length - 1]?.role !== "user") {
            contents[contents.length] = {
                parts: { text: "" },
                role: "user"
            }
        }

        const googleResponse = (await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelOption}:streamGenerateContent?key=${localStorage.google}&alt=sse`,
            {
                method: "POST",
                body: JSON.stringify({
                    contents,
                    generationConfig: { temperature: formData.get("temperature"), ...googleModels[modelOption] },
                })
            }
        )).body?.getReader()

        for (const file in googleFiles) {
            fetch(`${googleFiles[file]}?key=${localStorage.google}`, { method: "DELETE" })
        }

        let responseText

        while (requestFieldset.disabled) {
            const responsePacket = (await googleResponse?.read())?.value

            if (responsePacket) {
                responsePackets += textDecoder.decode(responsePacket)

                if (responsePackets.endsWith("\r\n\r\n")) {
                    const responseData = responsePackets.split("\r\n\r\n").slice(0, -1)
                    let thoughtText = ""

                    for (const data in responseData) {
                        const responseCandidate = JSON.parse(responseData[data].slice(6)).candidates[0]

                        if (responseCandidate.content?.parts) {
                            if (responseCandidate.content.parts[0].text) {
                                if (responseCandidate.content.parts[0].thought) {
                                    thoughtText += responseCandidate.content.parts[0].text
                                } else {
                                    if (!responseText) {
                                        responseText = /**@type {{ textarea: HTMLTextAreaElement, id: number }}*/(insertContent({ type: "text", parts: "", role: "model" }))
                                    }

                                    responseText.textarea.value += responseCandidate.content.parts[0].text
                                    textareaHeight(responseText.textarea)
                                    conversationContent[responseText.id].parts += responseCandidate.content.parts[0].text
                                }
                            } else {
                                let responseFile, srcFile

                                if (googleModels[modelOption].responseModalities?.[1]) {
                                    responseFile = atob(responseCandidate.content.parts[0].inlineData.data)
                                    srcFile = `data:;base64,${responseCandidate.content.parts[0].inlineData.data}`
                                } else {
                                    const responseAudio = atob(responseCandidate.content.parts[0].inlineData.data)
                                    responseFile = `RIFF\0\0\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0À]\0\0\0\0\0\0\0\0\x10\0data${String.fromCharCode(responseAudio.length % 256, responseAudio.length / 256 % 256, responseAudio.length / 65536 % 256, responseAudio.length / 16777216)}${responseAudio}`
                                    srcFile = `src = "data:audio/wav;base64,${btoa(responseFile)}" autoplay`
                                }

                                insertContent(
                                    {
                                        type: responseCandidate.content.parts[0].inlineData.mimeType,
                                        parts: Uint8Array.from(
                                            responseFile,
                                            (character) => {
                                                return character.charCodeAt(0)
                                            }
                                        ).buffer,
                                        role: "model"
                                    },
                                    srcFile
                                )

                                responseText = undefined
                            }
                        }

                        if (responseCandidate.finishReason) {
                            insertContent({ type: "text", parts: "", role: "user" })
                            requestFieldset.disabled = false
                        }
                    }

                    thoughtTextarea.value += thoughtText
                    responsePackets = ""
                }
            } else {
                errorP.innerHTML = JSON.parse(responsePackets).error.message
                requestFieldset.disabled = false
            }
        }
    } else {
        let role

        if (conversationContent[conversationContent.length - 1]?.role !== "user") {
            role = "user"
        } else {
            role = "model"
        }

        insertContent({ type: /**@type {string}*/(event.submitter?.innerHTML), parts: "", role })
    }
}

/**@type {HTMLButtonElement}*/(document.body.querySelector("#about")).onclick = () => {
    keyDialog.showModal()
    keyInput.focus()
}

keyDialog.onclick = (/**@type {MouseEvent}*/ event) => {
    if (!forgetButton.style.display && (event.clientY < keyDialog.offsetTop || event.clientX < keyDialog.offsetLeft || keyDialog.offsetTop + keyDialog.offsetHeight < event.clientY || keyDialog.offsetLeft + keyDialog.offsetWidth < event.clientX)) {
        keyDialog.close()
    }
}

forgetButton.onclick = () => {
    forgetButton.style.display = "none"
    invalidP.innerHTML = ""
    keyInput.focus()
    delete localStorage.google
}