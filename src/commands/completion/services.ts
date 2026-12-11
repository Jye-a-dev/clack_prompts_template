import type { SupportedShell } from './schemas.js';

export function generateCompletionScript(shell: SupportedShell, binName = 'clackcli'): string {
  switch (shell) {
    case 'bash':
      return `# bash completion for ${binName}
_${binName}_completions() {
  local cur prev commands global_flags
  COMPREPLY=()
  cur="\${COMP_WORDS[COMP_CWORD]}"
  prev="\${COMP_WORDS[COMP_CWORD-1]}"
  commands="example completion"
  global_flags="--json --yes --no-input --verbose --quiet --config --help --version"

  if [[ \${COMP_CWORD} -eq 1 ]]; then
    COMPREPLY=( $(compgen -W "\${commands} \${global_flags}" -- "\${cur}") )
    return 0
  fi

  case "\${COMP_WORDS[1]}" in
    example)
      COMPREPLY=( $(compgen -W "--name --template --features \${global_flags}" -- "\${cur}") )
      return 0
      ;;
    completion)
      COMPREPLY=( $(compgen -W "bash zsh fish powershell \${global_flags}" -- "\${cur}") )
      return 0
      ;;
  esac
}
complete -F _${binName}_completions ${binName}
`;

    case 'zsh':
      return `#compdef ${binName}

_${binName}() {
  local -a commands
  commands=(
    'example:Run interactive or non-interactive example scaffold'
    'completion:Generate shell completion script'
  )

  _arguments -C \\
    '--json[Output machine-readable JSON to stdout]' \\
    '--yes[Skip interactive prompts and accept defaults]' \\
    '--no-input[Disable interactive prompts]' \\
    '--verbose[Enable verbose logging]' \\
    '--quiet[Suppress informational logs]' \\
    '--config[Path to config JSON file]:file:_files' \\
    '--help[Show help]' \\
    '--version[Show version]' \\
    '1: :->cmds' \\
    '*::arg:->args'

  case $state in
    cmds)
      _describe 'command' commands
      ;;
    args)
      case $line[1] in
        completion)
          _values 'shell' bash zsh fish powershell
          ;;
        example)
          _arguments \\
            '--name[Project name]:name:' \\
            '--template[Template preset]:(minimal standard full)' \\
            '--features[Comma-separated features]:features:'
          ;;
      esac
      ;;
  esac
}

_${binName} "$@"
`;

    case 'fish':
      return `# fish completion for ${binName}
complete -c ${binName} -f
complete -c ${binName} -n "__fish_use_subcommand" -a "example" -d "Run example scaffold"
complete -c ${binName} -n "__fish_use_subcommand" -a "completion" -d "Generate shell completion script"
complete -c ${binName} -l json -d "Output JSON to stdout"
complete -c ${binName} -l yes -d "Skip prompts and accept defaults"
complete -c ${binName} -l no-input -d "Disable interactive prompts"
complete -c ${binName} -l verbose -d "Enable verbose logging"
complete -c ${binName} -l quiet -d "Suppress informational logs"
complete -c ${binName} -l config -r -d "Path to config JSON file"
complete -c ${binName} -l help -s h -d "Show help"
complete -c ${binName} -l version -s v -d "Show version"
complete -c ${binName} -n "__fish_seen_subcommand_from completion" -a "bash zsh fish powershell"
complete -c ${binName} -n "__fish_seen_subcommand_from example" -l name -r -d "Project name"
complete -c ${binName} -n "__fish_seen_subcommand_from example" -l template -r -a "minimal standard full" -d "Template preset"
complete -c ${binName} -n "__fish_seen_subcommand_from example" -l features -r -d "Comma-separated features"
`;

    case 'powershell':
      return `# PowerShell completion for ${binName}
Register-ArgumentCompleter -Native -CommandName '${binName}' -ScriptBlock {
  param($wordToComplete, $commandAst, $cursorPosition)
  $tokens = $commandAst.CommandElements | ForEach-Object { $_.Extent.Text }
  $globalFlags = @('--json', '--yes', '--no-input', '--verbose', '--quiet', '--config', '--help', '--version')

  if ($tokens.Count -le 2) {
    $candidates = @('example', 'completion') + $globalFlags
    $candidates | Where-Object { $_ -like "$wordToComplete*" } | ForEach-Object {
      [System.Management.Automation.CompletionResult]::new($_, $_, 'ParameterValue', $_)
    }
    return
  }

  $subcommand = $tokens[1]
  if ($subcommand -eq 'completion') {
    @('bash', 'zsh', 'fish', 'powershell') + $globalFlags | Where-Object { $_ -like "$wordToComplete*" } | ForEach-Object {
      [System.Management.Automation.CompletionResult]::new($_, $_, 'ParameterValue', $_)
    }
    return
  }

  if ($subcommand -eq 'example') {
    @('--name', '--template', '--features') + $globalFlags | Where-Object { $_ -like "$wordToComplete*" } | ForEach-Object {
      [System.Management.Automation.CompletionResult]::new($_, $_, 'ParameterValue', $_)
    }
  }
}
`;
  }
}
