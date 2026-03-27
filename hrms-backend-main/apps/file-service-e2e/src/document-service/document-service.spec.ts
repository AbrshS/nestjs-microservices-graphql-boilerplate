import axios from 'axios';

describe('GraphQL health query', () => {
  it('should return OK', async () => {
    const res = await axios.post('/graphql', {
      query: '{ health }',
    });

    expect(res.status).toBe(200);
    expect(res.data.data.health).toBe('OK');
  });
});
