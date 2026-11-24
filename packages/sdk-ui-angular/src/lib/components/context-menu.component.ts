import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ContextMenu as ContextMenuPreact, type ContextMenuProps } from '@sisense/sdk-ui-preact';
import { ComponentAdapter, createWrapperElement } from '@sisense/sdk-ui-preact/internal';

import {
  createPluginContextConnector,
  createSisenseContextConnector,
  createThemeContextConnector,
  rootContentId,
  rootId,
  styles,
  templateWithContent,
} from '../component-wrapper-helpers';
import { SisenseContextService } from '../services/sisense-context.service';
import { ThemeService } from '../services/theme.service';
import type { ArgumentsAsObject } from '../types/utility-types';

/**
 * Context Menu Component.
 *
 * @group Drilldown
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-context-menu',
  template: templateWithContent,
  styles,
})
export class ContextMenuComponent implements AfterViewInit, OnChanges, OnDestroy {
  /**
   * @internal
   */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * @internal
   */
  @ViewChild(rootContentId)
  preactContentRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!ContextMenuProps.position}
   */
  @Input()
  position: ContextMenuProps['position'];

  /**
   * {@inheritDoc @sisense/sdk-ui!ContextMenuProps.itemSections}
   */
  @Input()
  itemSections: ContextMenuProps['itemSections'];

  /**
   * {@inheritDoc @sisense/sdk-ui!ContextMenuProps.closeContextMenu}
   */
  @Output()
  contextMenuClose = new EventEmitter<
    ArgumentsAsObject<ContextMenuProps['closeContextMenu'], []>
  >();

  private componentAdapter: ComponentAdapter<typeof ContextMenuPreact>;

  /**
   * Constructor for the `ContextMenuComponent`.
   *
   * @param sisenseContextService - Sisense context service.
   * @param themeService - Theme service.
   */
  constructor(
    /**
     * Sisense context service.
     *
     * @category Constructor
     */
    public sisenseContextService: SisenseContextService,
    /**
     * Theme service.
     *
     * @category Constructor
     */
    public themeService: ThemeService,
  ) {
    this.componentAdapter = new ComponentAdapter(ContextMenuPreact, [
      createPluginContextConnector(this.sisenseContextService),
      createSisenseContextConnector(this.sisenseContextService),
      createThemeContextConnector(this.themeService),
    ]);
  }

  /**
   * @internal
   */
  ngAfterViewInit() {
    this.componentAdapter.render(this.preactRef.nativeElement, this.getPreactComponentProps());
  }

  /**
   * @internal
   */
  ngOnChanges() {
    if (this.preactRef) {
      this.componentAdapter.render(this.preactRef.nativeElement, this.getPreactComponentProps());
    }
  }

  private getPreactComponentProps(): ContextMenuProps {
    return {
      position: this.position,
      itemSections: this.itemSections,
      closeContextMenu: () => this.contextMenuClose.emit(),
      children: createWrapperElement(this.preactContentRef.nativeElement),
    };
  }

  /**
   * @internal
   */
  ngOnDestroy() {
    this.componentAdapter.destroy();
  }
}
