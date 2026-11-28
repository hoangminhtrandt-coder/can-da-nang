import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let keyPlayer: AudioPlayer | null = null;
let savePlayer: AudioPlayer | null = null;
let errorPlayer: AudioPlayer | null = null;

function playSoundAsset(
  playerRef: AudioPlayer | null,
  source: number,
  setRef: (player: AudioPlayer) => void
): void {
  if (Platform.OS === 'web') return;
  try {
    let player = playerRef;
    if (!player) {
      player = createAudioPlayer(source);
      setRef(player);
    }
    void player.seekTo(0).then(() => {
      player?.play();
    });
  } catch {
    // Audio playback is best-effort feedback
  }
}

export const SoundFeedback = {
  playKeyBeep(enabled: boolean): void {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => {});
    }
    if (!enabled) return;
    playSoundAsset(
      keyPlayer,
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('@/assets/sounds/beep_key.wav') as number,
      (p) => {
        keyPlayer = p;
      }
    );
  },

  playSaveBeep(enabled: boolean): void {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success
      ).catch(() => {});
    }
    if (!enabled) return;
    playSoundAsset(
      savePlayer,
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('@/assets/sounds/beep_save.wav') as number,
      (p) => {
        savePlayer = p;
      }
    );
  },

  playErrorBeep(enabled: boolean): void {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Error
      ).catch(() => {});
    }
    if (!enabled) return;
    playSoundAsset(
      errorPlayer,
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('@/assets/sounds/beep_error.wav') as number,
      (p) => {
        errorPlayer = p;
      }
    );
  },
};
