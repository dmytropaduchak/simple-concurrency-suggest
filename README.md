# simple-concurrency-suggest

Suggest adding concurrency: on PR/deploy workflows that lack it.

## Usage

```yaml
name: Simple Concurrency Suggest
on:
  pull_request:

permissions:
  contents: read
  pull-requests: write

jobs:
  simple-concurrency-suggest:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: dmytropaduchak/simple-concurrency-suggest@v0.1.0
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
```

## Develop

```bash
npm install && npm run build
```
