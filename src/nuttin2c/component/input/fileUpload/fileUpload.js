import { ContainerEvent, ContainerFileData } from "containerbridge_v1";
import { Logger, Method } from "coreutil_v1";
import { CanvasStyles,
    Component,
    EventManager,
    SimpleElement,
    StyleSelectorAccessor,
    HTML,
    StateManager,
    StylesheetBuilder,
    Stylesheet,
    ComponentBuilder,
    InlineComponentFactory,
    RequiredValidator,
    PrimitiveValidator,
    AndValidatorSet
} from "nuttin2c-core_v1";
import { InjectionPoint, PrototypeConfig, Provider, TypeConfigPack } from "mindi_v1";
import { FileUploadEntry } from "./fileUploadEntry/fileUploadEntry.js";
import { CommonEvents } from "../../common/commonEvents.js";

const LOG = new Logger("FileUpload");
const DEFAULT_MAX_FILE_SIZE = 1024 * 1024; // 1 MB

export class FileUpload {

	static DEFAULT_PLACEHOLDER = "FileUpload";

	static EVENT_CLICKED = CommonEvents.CLICKED;
    static EVENT_FILE_ADDED = "fileAdded";
    static EVENT_FILE_REMOVED = "fileRemoved";
    static EVENT_UPLOAD_COMPLETE = "uploadComplete";
    static EVENT_UPLOAD_RESET = "uploadReset";

    /**
     * 
     * @param {string} name 
     * @param {boolean} multiple
     * @param {Array<string>} fileTypeArray
     */
    constructor(name, multiple = false, fileTypeArray = [], required = false, maxFileSize = DEFAULT_MAX_FILE_SIZE) {
        
        /** @type {InlineComponentFactory} */
        this.componentFactory = InjectionPoint.instance(InlineComponentFactory);

        /** @type {EventManager} */
        this.events = new EventManager();

        /** @type {Component} */
        this.component = null;

        /** @type {string} */
        this.name = name;

        /** @type {boolean} */
        this.multiple = multiple;
        
        /** @type {string[]} */
        this.fileTypeArray = fileTypeArray;

        /** @type {StateManager<ContainerFileData>}  */
        this.fileArrayState = new StateManager();
        this.fileArrayState.react(this, this.checkFileUploadComplete);

        /** @type {Provider<FileUploadEntry>} */
        this.fileUploadEntryProvider = InjectionPoint.provider(FileUploadEntry);

        /** @type {RequiredValidator} */
        this.requiredValidator = new RequiredValidator(false, required);

        /** @type {PrimitiveValidator} */
        this.sizeValidator = new PrimitiveValidator(true, true, true);

        /** @type {AndValidatorSet} */
        this.validator = new AndValidatorSet()
            .withValidator(this.requiredValidator)
            .withValidator(this.sizeValidator);

        /** @type {number} */
        this.totalFileSize = 0;

        /** @type {number} */
        this.maxFileSize = maxFileSize;

    }

    /**
     * 
     * @param {StylesheetBuilder} stylesheetBuilder 
     * @returns {Stylesheet}
     */
    static buildStylesheet(stylesheetBuilder) {
       stylesheetBuilder
            .selector(".file-upload-error")
            .open()
                .style("width", "fit-content")
                .style("color", "#333333")
                .style("transform", "translate(+5px,-5px)")
                .style("background-color", "#FFFFE0")
                .style("font-weight", "normal")
                .style("font-size", "14px")
                .style("border-radius", "8px")
                .style("position", "relative")
                .style("z-index", "99999998")
                .style("box-sizing", "border-box")
                .style("box-shadow", "0 1px 8px rgba(0,0,0,0.5)")
                .style("cursor", "pointer")
            .close()

            .selector(".file-upload-error-hidden")
            .open()
                .style("transition", "max-height .3s .2s, padding .3s .2s, opacity .2s 0s, visibility 0s .2s")
                .style("opacity", "0")
                .style("padding", "0px 0px")
                .style("max-height", "0px")
                .style("display", "block")
                .style("visibility", "hidden")
            .close()

            .selector(".file-upload-error-visible")
            .open()
                .style("transition", "max-height .3s, padding .2s, opacity .2s .2s")
                .style("opacity", "1")
                .style("padding", "10px 20px")
                .style("max-height", "50px")
                .style("display", "block")
                .style("visibility", "visible")
                .style("margin-top", "10px")
            .close()

            .selector(".file-upload-error i")
            .open()
                .style("position", "absolute")
                .style("top", "100%")
                .style("left", "30%")
                .style("margin-left", "-15px")
                .style("width", "30px")
                .style("height", "15px")
                .style("overflow", "hidden")
            .close()

            .selector(".file-upload-box")
            .open()
                .style("border", "2px dashed #ced4da")
                .style("border-radius", "0.25rem")
                .style("padding", "1rem 1rem 0.5rem 1rem")
                .style("cursor", "pointer")
                .style("transition", "background-color 0.15s ease-in-out, border-color 0.15s ease-in-out")
                .style("margin-bottom", "15pt")
            .close()

            .selector(".file-upload-box-instructions")
            .open()
                .style("text-align", "center")
            .close()

            .selector(".file-upload-box-instructions-icon")
            .open()
                .style("width", "48px")
                .style("height", "48px")
                .style("margin", "0 auto 0 auto")
                .style("background-size", "contain")
                .style("background-repeat", "no-repeat")
                .style("background-position", "center")
                .style("color", "#e1e1e1")
                .style("font-size", "3rem")
            .close()

            .selector(".file-upload-box-instructions-text")
            .open()
                .style("font-size", "1rem")
                .style("color", "#6c757d")
            .close()

            .selector(".file-upload-box-dragover")
            .open()
                .style("background-color", "#e9ecef")
                .style("border-color", "#80bdff")
            .close()

            .selector(".file-upload-input")
            .open()
                .style("display", "none")
            .close()

            .selector(".file-upload-unsupported-file")
            .open()
                .style("color", "#dc3545")
                .style("font-size", "0.875rem")
                .style("padding", "0.25rem 0")
                .style("border-left", "3px solid #dc3545")
                .style("padding-left", "0.5rem")
                .style("margin-top", "0.50rem")
                .style("background-color", "#f8d7da")
                .style("border-radius", "0.25rem")
            .close()
           
            .selector(".file-upload-file-list")
            .open()
                .style("min-width", "0")
            .close()

            .selector(".file-upload-file-size-line")
            .open()
                .style("font-size", "0.875rem")
                .style("color", "#6c757d")
                .style("text-align", "right")
                .style("margin-top", "1rem")
            .close()
           
            .selector(".file-upload-invalid")
            .open()
                .style("color", "#dc3545")
                .style("font-weight", "bold")
            .close();
         return stylesheetBuilder.build();
    }

    /**
     * 
     * @param {ComponentBuilder} componentBuilder 
     * @returns {Component}
     */
    static buildComponent(componentBuilder) {
        componentBuilder
            .root("div")
            .open()
                .node("div", "id=fileUploadError", "class=file-upload-error file-upload-error-hidden")
                .open()
                    .text("Invalid file-upload")
                    .node("i")
                .close()
                .node("div", "id=uploadBox", "class=file-upload-box")
                .open()
                    .node("div", "id=instructions", "class=file-upload-box-instructions")
                    .open()
                        .node("input", "id=fileInput", "type=file", "class=file-upload-input")
                        .node("div", "id=uploadBoxIcon", "class=fas fa-upload file-upload-box-instructions-icon")
                    .close()
                    .node("div", "id=unsupported")
                    .node("div", "id=fileList", "class=file-upload-file-list")
                    .node("div", "class=file-upload-file-size-line cntr cntr-columns cntr cntr-maintain-size")
                    .open()
                        .node("div", "id=totalFileSize", "class=file-upload-total-file-size")
                        .node("div", "class=cntr-override-grow-only")
                        .node("div", "id=maxFileSize", "class=file-upload-max-file-size")
                    .close()
            .close();
        return componentBuilder.build();
    }

    postConfig() {
        this.component = this.componentFactory.create(FileUpload);
        CanvasStyles.enableStyle(FileUpload.name);

        
        /** @type {SimpleElement} */
        const uploadBox = this.component.get("uploadBox");
        uploadBox.listenTo("dragover", this.dragOver, this);
        uploadBox.listenTo("dragleave", this.dragLeave, this);
        uploadBox.listenTo("drop", this.fileDropped, this);
        uploadBox.listenTo("click", this.fileInputClicked, this);

        if (this.multiple) {
            const fileInput = this.component.get("fileInput");
            fileInput.containerElement.setAttributeValue("multiple", "multiple");
        }

        const fileInput = this.component.get("fileInput");
        fileInput.listenTo("change", this.fileInputChanged, this);

        this.validateUploadSize(this.totalFileSize, this.maxFileSize);

    }

    /**
     * 
     * @param {Number} selected 
     * @param {Number} max 
     */
    validateUploadSize(bytesSelected, bytesMax) {
        const totalMb = bytesSelected / (1024 * 1024);
        const maxMb = bytesMax / (1024 * 1024);

        this.sizeValidator.validate(bytesSelected <= bytesMax);
        if (!this.sizeValidator.isValid()) {
            const totalFileSizeText = `Too large: ${totalMb.toFixed(2)} MB`;
            const maxFileSizeText = `Limit: ${maxMb.toFixed(2)} MB`;
            this.component.setChild("totalFileSize", totalFileSizeText);
            this.component.setChild("maxFileSize", maxFileSizeText);
            StyleSelectorAccessor.from(this.component.get("totalFileSize")).enable("file-upload-invalid");
            return;
        }

        const totalFileSizeText = `Size: ${totalMb.toFixed(2)} MB`;
        const maxFileSizeText = `Limit: ${maxMb.toFixed(2)} MB`;
        this.component.setChild("totalFileSize", totalFileSizeText);
        this.component.setChild("maxFileSize", maxFileSizeText);
        StyleSelectorAccessor.from(this.component.get("totalFileSize")).disable("file-upload-invalid");
    }

    /**
     * 
     * @param {ContainerEvent} event 
     */
    fileInputClicked(event) {
        const fileInput = this.component.get("fileInput");
        fileInput.containerElement.value = null;
        fileInput.containerElement.click();
    }


    /**
     * @param {ContainerEvent} event
     */
    fileInputChanged(event) {
        this.processFiles(event, event.files);
    }

    /**
     * @param {ContainerEvent} event
     * @param {ContainerFileData[]} files
     */
    async processFiles(event, files) {
        const supportedFiles = [];
        const unsupportedFiles = [];
        const addedFiles = [];

        let newTotalFileSize = 0;

        const newFiles = files.filter(file => !this.fileAlreadySeleted(file));
        if (newFiles.length === 0) {
            return;
        }

        for (const file of newFiles) {
            const supportedFile = this.isFileTypeSupported(file);
            const fileAlreadySeleted = this.fileAlreadySeleted(file);
            if (supportedFile && !fileAlreadySeleted) {
                supportedFiles.push(file);
            }
            if (!supportedFile) {
                unsupportedFiles.push(file);
            }
        }

        // Handle supported files
        if (supportedFiles.length > 0) {
            if (this.multiple === false) {
                this.fileArrayState.reset();
            }
            for (const file of supportedFiles) {
                addedFiles.push(await this.fileArrayState.updateDomain(file, file.name));
                if (this.multiple === false) {
                    break;
                }
            }
        }

        for (const file of supportedFiles) {
            newTotalFileSize += file.size;
        }

        this.totalFileSize = newTotalFileSize;

        // Show unsupported files
        this.showUnsupportedFiles(unsupportedFiles);
        await this.updateFileList();

        this.validateUploadSize(this.totalFileSize, this.maxFileSize);

        // Trigger file added event for each supported file
        if (this.validator.isValid()) {
            for (const file of addedFiles) {
                this.events.trigger(FileUpload.EVENT_FILE_ADDED, [event, file]);
            }
        }
    }

    fileAlreadySeleted(file) {
        return this.fileArrayState.domainMap.has(file.name);
    }

    /**
     * Check if file type is supported
     * @param {ContainerFileData} file
     * @returns {boolean}
     */
    isFileTypeSupported(file) {
        // If fileTypeArray is empty, accept all files
        if (this.fileTypeArray.length === 0) {
            return true;
        }

        // Check if file's MIME type matches any in the fileTypeArray
        return this.fileTypeArray.includes(file.type);
    }

    /**
     * Display unsupported files in the unsupported div
     * @param {Array<File>} unsupportedFiles
     */
    showUnsupportedFiles(unsupportedFiles) {
        const unsupportedDiv = this.component.get("unsupported");
        unsupportedDiv.clear();

        if (unsupportedFiles.length > 0) {
            unsupportedDiv.clear();
            for (const file of unsupportedFiles) {
                const messageElement = HTML.custom("div");
                messageElement.setAttributeValue("class","file-upload-unsupported-file");
                messageElement.setChild(`File "${file.name}" is not supported.`);
                unsupportedDiv.addChild(messageElement);
            }
        }
    }

    /**
     * @param {ContainerEvent} event
     */
    dragOver(event) {
        event.preventDefault();
        event.stopPropagation();

        const uploadBox = this.component.get("uploadBox");
        StyleSelectorAccessor.from(uploadBox).enable("file-upload-box-dragover");
    }

    /**
     * @param {ContainerEvent} event
     */
    dragLeave(event) {
        event.preventDefault();
        event.stopPropagation();

        const uploadBox = this.component.get("uploadBox");
        StyleSelectorAccessor.from(uploadBox).disable("file-upload-box-dragover");
    }

    /**
     *  @param {ContainerEvent} event
     */
    fileDropped(event) {
        event.preventDefault();
        event.stopPropagation();

        const uploadBox = this.component.get("uploadBox");
        StyleSelectorAccessor.from(uploadBox).disable("file-upload-box-dragover");

        this.processFiles(event.files);
    }

    async updateFileList() {
        const fileList = this.component.get("fileList");
        fileList.clear();
        this.events.trigger(FileUpload.EVENT_UPLOAD_RESET);
        for (const file of this.fileArrayState.domainMap.values()) {
            const fileEntry = await this.fileUploadEntryProvider.get([file]);
            fileEntry.events.listenTo(FileUploadEntry.EVENT_REMOVE_CLICKED, this.removeFileEntry, this);
            this.fileArrayState.react(fileEntry, fileEntry.updateProgress, null, file.name);
            fileList.addChild(fileEntry.component);
        }
        if (this.fileArrayState.domainMap.size > 0) {
            this.requiredValidator.valid();
        } else {
            this.requiredValidator.invalid();
        }
    }

    checkFileUploadComplete() {
        if (this.fileArrayState.domainMap.size === 0) {
            this.events.trigger(FileUpload.EVENT_UPLOAD_RESET);
            return;
        }
        for (const file of this.fileArrayState.domainMap.values()) {
            if (!file.uploadComplete) {
                return;
            }
        }
        this.events.trigger(FileUpload.EVENT_UPLOAD_COMPLETE, [this.fileArrayState.objectArray]);
    }

    /**
     * 
     * @param {ContainerEvent} event
     * @param {File} file
     * @param {any} args
     */
    async removeFileEntry(event, file, args) {
        this.fileArrayState.remove(file.name);
        // Clear unsupported files when updating file list
        const unsupportedDiv = this.component.get("unsupported");
        unsupportedDiv.clear();
        await this.updateFileList();
        // Prevent the click event from bubbling up to the upload box
        event.stopPropagation();
        this.checkFileUploadComplete();

        let newTotalFileSize = 0;
        const supportedFiles = Array.from(this.fileArrayState.domainMap.values());
        for (const file of supportedFiles) {
            newTotalFileSize += file.size;
        }
        this.totalFileSize = newTotalFileSize;
        
        this.validateUploadSize(this.totalFileSize, this.maxFileSize);
    }

    clicked(event) {
        this.events.trigger(FileUpload.EVENT_CLICKED, [event]);
    }

    focus() {

    }
}

TypeConfigPack.instance().addTypeConfig("nuttin2c-ui", PrototypeConfig.unnamed(FileUpload));