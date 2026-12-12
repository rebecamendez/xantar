  describe('{{kebab}} ({{snake}})', () => {
    describe('given a restaurant', () => {
      describe('when a customer calls the tool', () => {
        it('should answer with the restaurant (result)', async () => {
          const result = await api.callTool('{{snake}}', { restaurantId }, { token: anaToken });

          expect(result.isError).toBeUndefined();
          expect(result.structuredContent).toStrictEqual({ id: restaurantId });
        });
      });
    });
  });
