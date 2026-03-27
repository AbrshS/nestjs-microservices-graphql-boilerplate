import { Test } from '@nestjs/testing';
import { SharedI18nModule } from './shared-i18n.module';

describe('SharedI18nModule', () => {
  it('should compile the module', async () => {
    const module = await Test.createTestingModule({
      imports: [SharedI18nModule],
    }).compile();

    expect(module).toBeDefined();
  });
});
