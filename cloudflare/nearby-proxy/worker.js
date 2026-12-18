const proxy = {
  async fetch(request, env) {
    return env.NEARBY_APP.fetch(request);
  },
};

export default proxy;
