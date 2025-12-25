export interface ElectronAPI {
  platform: string
  send: (channel: string, data: any) => void
  receive: (channel: string, func: Function) => void
}
