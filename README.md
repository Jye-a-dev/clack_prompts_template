# clackcli — Production-Ready TypeScript CLI Template

Template CLI chuẩn production sử dụng `@clack/prompts`, `node:util` (`parseArgs`), `zod`, và `tsup` (ESM, Node.js `>=22`).

## Tech Stack (Phiên bản đã cài đặt)

| Thành phần | Phiên bản | Vai trò |
| --- | --- | --- |
| `@clack/prompts` | `^1.9.0` | Interactive CLI prompts & spinners (trên `stderr`) |
| `picocolors` | `^1.1.1` | ANSI color nhẹ, hỗ trợ `NO_COLOR=1` |
| `zod` | `^4.6.7` | Runtime validation & fail-fast config |
| `dotenv` | `^18.0.10` | Nạp biến môi trường từ `.env` |
| `typescript` | `^6.0.3` | Type-checking (`strict`, `noUncheckedIndexedAccess`) |
| `tsup` | `^9.0.0` | Bundle ESM + shebang `#!/usr/bin/env node` |
| `tsx` | `^4.23.15` | Chạy trực tiếp TypeScript khi dev |
| `vitest` | `^5.1.2` | Integration test CLI trên `dist/main.js` |
| `@types/node` | `^26.6.12` | Type definitions cho Node.js |
| `eslint` / `typescript-eslint` | `^10.16.0` / `^8.75.0` | ESLint v10 flat config |
| `prettier` / `eslint-config-prettier` | `^3.10.2` / `^10.2.0` | Code formatting |
| `husky` / `lint-staged` | `^9.1.7` / `^17.7.0` | Git hooks (`pre-commit`, `commit-msg`) |
| `@commitlint/cli` / `config-conventional` | `^21.3.0` | Kiểm tra chuẩn Conventional Commits |

## Quick Start

```bash
npm install
npm run build
node dist/main.js --help
```

Chế độ phát triển (không cần build lại):

```bash
npm run dev -- example --name my-app --yes
```

## Commands & Global Flags

| Lệnh | Mô tả |
| --- | --- |
| `clackcli example` | Chạy workflow tương tác hoặc non-interactive để tạo kế hoạch scaffold |
| `clackcli completion <shell>` | Sinh script shell completion (`bash`, `zsh`, `fish`, `powershell`) |

### Global Flags

| Flag | Short | Mô tả |
| --- | --- | --- |
| `--json` | — | Xuất kết quả JSON thuần ra `stdout` (tự động bỏ qua prompt) |
| `--yes` | `-y` | Bỏ qua prompt tương tác và dùng giá trị mặc định |
| `--no-input` | — | Tắt hoàn toàn prompt tương tác |
| `--verbose` | — | Bật log chi tiết ra `stderr` |
| `--quiet` | `-q` | Ẩn log thông tin |
| `--config <path>` | — | Đường dẫn tới file JSON cấu hình cục bộ |
| `--help` | `-h` | Hiển thị trợ giúp |
| `--version` | `-v` | Hiển thị phiên bản |

### Ví dụ sử dụng với Pipe & `NO_COLOR`

```bash
# Xuất JSON thuần ra stdout để pipe qua jq (prompts/spinners đi ra stderr)
clackcli example --name demo-app --template minimal --features logger,testing --json | jq '.filesPlanned'

# Tắt màu ANSI hoàn toàn
NO_COLOR=1 clackcli example --yes --name nocolor-app

# Cài đặt completion cho Bash hoặc PowerShell
clackcli completion bash > ~/.local/share/bash-completion/completions/clackcli
clackcli completion powershell | Out-String | Invoke-Expression
```

## Cấu hình `.env` & Thứ tự ưu tiên

Thứ tự ưu tiên (từ cao xuống thấp):

| Thứ tự | Nguồn | Mô tả |
| --- | --- | --- |
| 1 | **CLI Flags** | Tham số truyền trực tiếp qua dòng lệnh |
| 2 | **OS Env / `.env`** | Biến môi trường hệ điều hành hoặc file `.env` |
| 3 | **Local Config** | File truyền qua `--config`, `.clackclirc.json`, hoặc `config.json` |
| 4 | **Defaults** | Giá trị mặc định trong Zod schema (`src/config/env.ts`) |

Biến môi trường mẫu (`.env.example`):

```env
APP_ENV=development
LOG_LEVEL=info
API_BASE_URL=http://localhost:3000/api
```

## Cấu trúc thư mục

```text
clack_prompts_template/
├── .github/pull_request_template.md
├── .husky/
│   ├── commit-msg
│   └── pre-commit
├── .vscode/
│   ├── extensions.json
│   └── settings.json
├── src/
│   ├── commands/
│   │   ├── completion/
│   │   │   ├── command.ts
│   │   │   ├── schemas.ts
│   │   │   └── services.ts
│   │   └── example/
│   │       ├── command.ts
│   │       ├── schemas.ts
│   │       └── services.ts
│   ├── config/
│   │   └── env.ts
│   ├── lib/
│   │   ├── config-loader.ts
│   │   ├── errors.ts
│   │   ├── fs.ts
│   │   ├── printer.ts
│   │   └── prompt.ts
│   └── main.ts
├── tests/
│   └── cli.test.ts
├── AGENTS.md
├── CLAUDE.md
├── commitlint.config.js
├── eslint.config.js
├── package.json
├── tsconfig.json
└── tsup.config.ts
```

## Scripts

- `npm run dev` — Chạy CLI bằng `tsx`
- `npm run build` — Build bundle ESM bằng `tsup` ra `dist/main.js`
- `npm start` — Chạy file đã build `node dist/main.js`
- `npm run type-check` — Kiểm tra kiểu TypeScript (`tsc --noEmit`)
- `npm run lint` — Kiểm tra ESLint
- `npm run format` — Định dạng mã nguồn bằng Prettier
- `npm test` — Chạy Vitest integration tests

## Conventional Commits

Dự án sử dụng `husky` + `@commitlint/cli` theo chuẩn Conventional Commits:

```text
feat: add new subcommand
fix: handle non-tty stderr output
docs: update README examples
chore: update dependencies
```
