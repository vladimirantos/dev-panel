export interface DevPanelApplication {
    readonly id: string;
    readonly name: string;
    readonly version?: string;
    readonly framework?: string;
    readonly frameworkVersion?: string;
}