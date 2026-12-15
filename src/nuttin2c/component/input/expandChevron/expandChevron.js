import {
    CanvasStyles,
    Component,
    InputElementDataBinding,
    EventManager,
    StylesheetBuilder,
    Stylesheet,
    ComponentBuilder,
    InlineComponentFactory,
    Css3StylesheetBuilder,
    StyleSelectorAccessor
} from "nuttin2c-core_v1";
import { InjectionPoint, PrototypeConfig, TypeConfigPack } from "mindi_v1";
import { Logger } from "coreutil_v1";
import { CommonEvents } from "../../common/commonEvents";
import { ContainerEvent } from "containerbridge_v1";

const LOG = new Logger("ExpandChevron");

export class ExpandChevron {
    
    static EVENT_ENABLED = CommonEvents.ENABLED;
    static EVENT_DISABLED = CommonEvents.DISABLED;
    static EVENT_CHANGED = CommonEvents.CHANGED;

    /**
     * 
     * @param {object} model
     * @param {string} size
     */
    constructor(model = null, size = "medium", clickTrap = true) {
        
        /** @type {InlineComponentFactory} */
        this.componentFactory = InjectionPoint.instance(InlineComponentFactory);

        /** @type {EventManager} */
        this.events = new EventManager();

        /** @type {Component} */
        this.component = null;

        /** @type {object} */
        this.model = model;

        /** @type {boolean} */
        this.expanded = false;

        /** @type {string} */
        this.size = size;

        /** @type {boolean} */
        this.clickTrap = clickTrap;

    }

    /**
     * 
     * @param {StylesheetBuilder} stylesheetBuilder 
     * @returns {Stylesheet}
     */
    static buildStylesheet(stylesheetBuilder) {
        const css3StylesheetBuilder = Css3StylesheetBuilder.create(stylesheetBuilder);
        css3StylesheetBuilder

            .selector(".expand-chevron")
                .cursor("pointer")

            .selector(".expand-chevron input")
                .opacity("0")
                .width("0")
                .height("0")

            .selector(".expand-chevron-icon")
                .transition(["transform", ".4s"])
                .transform("rotate(0deg) translateX(0)")

            .selector(".expand-chevron-icon-small")
                .fontSize("1em")
                
            .selector(".expand-chevron-icon-medium")
                .fontSize("1.4em")

            .selector(".expand-chevron-icon-large")
                .fontSize("2em")

            .selector(".expand-chevron input:checked + .expand-chevron-icon")
                .transition(["transform", ".4s"])
                .transform("rotate(90deg) translateX(0)")

            .selector(".expand-chevron input:disabled + .expand-chevron-icon")
                .opacity("0.6")

        return css3StylesheetBuilder.build();
    }

    /**
     * 
     * @param {ComponentBuilder} conmponentBuilder 
     * @returns {Component}
     */
    static buildComponent(conmponentBuilder) {
        return conmponentBuilder
            .root("label", "id=label", "class=cntr cntr-columns cntr-centered expand-chevron")
            .open()
                .node("input", "id=checkbox", "type=checkbox")
                .node("i", "id=icon", "class=expand-chevron-icon fas fa-chevron-right")
            .close()
            .build();
    }

    postConfig() {
        this.component = this.componentFactory.create(ExpandChevron);
        CanvasStyles.enableStyle(ExpandChevron.name);

        if (this.model) {
            InputElementDataBinding.link(this.model).to(this.component.get("checkbox"));
        }

        StyleSelectorAccessor.from(this.component.get("icon")).enable(`expand-chevron-icon-${this.size}`);
        
        this.component.get("checkbox").listenTo("change", this.changed, this);
        this.component.get("checkbox").listenTo("click", this.clickTrapCheck, this);
        this.component.get("icon").listenTo("click", this.clickTrapCheck, this);
        this.component.get("label").listenTo("click", this.clickTrapCheck, this);
    }

    /**
     * 
     * @param {ContainerEvent} event 
     */
    async clickTrapCheck(event) {
        // Containing element may have a click listener that should not be triggered
        // when this checkbox is clicked, instead the change event should be handled
        if (!this.clickTrap) {
            event.stopPropagation();
        }
    }

    /**
     * 
     * @param {ContainerEvent} event 
     */
    async changed(event) {
        event.stopPropagation();
        const oldValue = this.expanded;
        const newValue = this.component.get("checkbox").containerElement.checked;
        this.expanded = newValue;
        await this.signalChange(event, oldValue, newValue);
    }

    /**
     * Set the toggle state programmatically
     * @param {boolean} expanded 
     * @returns {Promise<void>}
     */
    async toggle(expanded = null) {
        const oldValue = this.expanded;
        const newValue = !oldValue;
        this.component.get("checkbox").containerElement.checked = newValue;
        this.expanded = newValue;
        await this.signalChange(null, oldValue, newValue);
    }

    async signalChange(event = null, oldValue = null, newValue = null) {
        if (oldValue !== newValue) {
            await this.events.trigger(ExpandChevron.EVENT_CHANGED, [event, newValue]);
        }

        if (newValue) {
            await this.events.trigger(ExpandChevron.EVENT_ENABLED, [event]);
        } else {
            await this.events.trigger(ExpandChevron.EVENT_DISABLED, [event]);
        }
    }

    /**
     * Get the current toggle state
     * @returns {boolean}
     */
    isExpanded() {
        return this.expanded;
    }

}

TypeConfigPack.instance().addTypeConfig("nuttin2c-ui", PrototypeConfig.unnamed(ExpandChevron));