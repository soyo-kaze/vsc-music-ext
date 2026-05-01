// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it wi
// th the alias vscode in your code below
import * as vscode from "vscode";
import { exec, execSync } from "child_process";

// Function to check and install playerctl on Linux
function ensurePlayerctlInstalled() {
  if (process.platform !== "linux") {
    return;
  }

  try {
    // Check if playerctl exists
    execSync("command -v playerctl");
  } catch (error) {
    // If it doesn't exist, ask the user to install it
    vscode.window
      .showInformationMessage(
        "Music Controller: 'playerctl' is required for Linux. Would you like to install it?",
        "Install Now",
      )
      .then((selection) => {
        if (selection === "Install Now") {
          const terminal = vscode.window.createTerminal("Install Playerctl");
          terminal.show();
          // This command works for Ubuntu/Debian based systems
          terminal.sendText("sudo apt install -y playerctl");
        }
      });
  }
}

// Function to get playback status and current track name
function updatePlaybackStatus(playPauseBtn: vscode.StatusBarItem) {
  exec("playerctl status", (error, stdout) => {
    if (error) {
      console.error(`Error getting playback status: ${error.message}`);
      playPauseBtn.text = "$(play) Play";
      return;
    }

    const status = stdout.trim();
    console.log(`Playback status: ${status}`);
    if (status === "Playing") {
      exec(
        "playerctl metadata --format '{{artist}} - {{title}}'",
        (err, trackInfo) => {
          if (!err) {
            playPauseBtn.text = `$(debug-pause) ${trackInfo.trim()}`;
          } else {
            playPauseBtn.text = "$(debug-pause) Pause";
          }
        },
      );
    } else {
      playPauseBtn.text = "$(play) Play";
    }
  });
}

// Function to start a loop that checks playback status every second
function startPlaybackStatusLoop(playPauseBtn: vscode.StatusBarItem) {
  let previousStatus = "";
  let previousTrack = "";

  setInterval(() => {
    updatePlaybackStatus(playPauseBtn);
  }, 1000); // Check every second
}

// Helper function to execute media commands
function executeMediaCommand(
  playPauseBtn: vscode.StatusBarItem,
  commandType: "playpause" | "next" | "previous",
) {
  const action = commandType === "playpause" ? "play-pause" : commandType;
  const command = `playerctl ${action}`;

  exec(command, (error) => {
    if (error) {
      vscode.window.showErrorMessage(
        `Failed to control music: ${error.message}`,
      );
    }
    setTimeout(() => updatePlaybackStatus(playPauseBtn), 500); // Update status after a short delay
  });
}

// Update the activate function to include only Linux support
export function activate(context: vscode.ExtensionContext) {
  ensurePlayerctlInstalled();
  console.log('Congratulations, your extension "vsc-music-ext" is now active!');

  const disposable = vscode.commands.registerCommand(
    "vsc-music-ext.helloWorld",
    () => {
      const message = "Hello VSC from soyokaze!";
      vscode.window.showInformationMessage(message);
    },
  );

  const timeCommand = vscode.commands.registerCommand(
    "vsc-music-ext.time",
    () => {
      vscode.window.showWarningMessage(
        `Current time: ${new Date().toLocaleTimeString()}`,
      );
    },
  );

  let playPauseCmd = vscode.commands.registerCommand(
    "music-controller.playPause",
    () => {
      executeMediaCommand(playPauseBtn, "playpause");
    },
  );

  let nextCmd = vscode.commands.registerCommand(
    "music-controller.nextTrack",
    () => {
      executeMediaCommand(playPauseBtn, "next");
    },
  );

  let prevCmd = vscode.commands.registerCommand(
    "music-controller.prevTrack",
    () => {
      executeMediaCommand(playPauseBtn, "previous");
    },
  );

  const prevBtn = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    101,
  );
  prevBtn.command = "music-controller.prevTrack";
  prevBtn.text = "$(chevron-left) Previous";
  prevBtn.show();

  const playPauseBtn = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    100,
  );
  playPauseBtn.command = "music-controller.playPause";
  playPauseBtn.text = "$(play) Play/Pause";
  playPauseBtn.show();

  const nextBtn = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
    99,
  );
  nextBtn.command = "music-controller.nextTrack";
  nextBtn.text = "$(chevron-right) Next";
  nextBtn.show();

  startPlaybackStatusLoop(playPauseBtn);

  context.subscriptions.push(
    prevCmd,
    playPauseCmd,
    nextCmd,
    prevBtn,
    playPauseBtn,
    nextBtn,
  );

  context.subscriptions.push(timeCommand);
  context.subscriptions.push(disposable);
}

// This method is called when your extension is deactivated
export function deactivate() {}
