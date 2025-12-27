
export enum CallStatus {
  IDLE = 'IDLE',
  CONNECTING = 'CONNECTING',
  ACTIVE = 'ACTIVE',
  ERROR = 'ERROR'
}

export interface Character {
  id: string;
  name: string;
  role: string;
  personality: string;
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  avatarUrl: string;
  color: string;
}

export interface AudioState {
  isMuted: boolean;
  isSpeakerOn: boolean;
}
