  describe('{{kebab}} ({{method}} {{path}})', () => {
    {{pathParams}}
    describe('given a restaurant', () => {
      describe('when a customer calls it', () => {
        it('should answer with the restaurant ({{status}} {{statusText}})', async () => {
          const response = await api.request('{{method}}', `{{pathTemplate}}`, {{requestOptions}});

          expect(response.status).toBe({{status}});
          expect(await response.json()).toStrictEqual({ id: restaurantId });
        });
      });
    });
  });
