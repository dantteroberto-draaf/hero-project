import { describe, expect, it } from 'vitest';
import { getMissionEnemyVisual } from './enemies.js';

describe('getMissionEnemyVisual', () => {
  it('mostra na janela da missão o mesmo vilão que aparece no combate', () => {
    const first = getMissionEnemyVisual('suburbio_saci_apagao');
    expect(getMissionEnemyVisual('suburbio_saci_apagao')).toEqual(first);
    expect(first.equippedAssetKeys.weapon).toBeTruthy();
    expect(getMissionEnemyVisual('suburbio_boto_baile')).not.toEqual(first);
  });
});
