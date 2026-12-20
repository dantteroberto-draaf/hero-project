import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Configuração inicial do Capacitor.
 * Nota para Fase 4 (empacotamento Android/iOS):
 * Ao gerar os projetos nativos (`npx cap add android` / `ios`), travar a orientação
 * em horizontal (`sensorLandscape` no AndroidManifest.xml e
 * `UIInterfaceOrientationLandscape*` no Info.plist).
 */
const config: CapacitorConfig = {
  appId: 'br.com.heroproject.app',
  appName: 'Hero Project',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
