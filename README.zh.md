[English](README.md) | [日本語](README.ja.md) | **简体中文** | [한국어](README.ko.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md)

# UI Sounds

就像 Mac 和 Windows 在系统事件发生时播放提示音一样，为 Obsidian 的主要操作加上音效。
插件使用自带的音效，不会使用电脑的系统声音。

| 操作 | 默认 | 何时播放 |
| --- | --- | --- |
| 创建 | 开 | 创建笔记或文件夹 |
| 删除 | 开 | 将笔记或文件夹移到回收站 |
| 移动或重命名 | 开 | 拖动文件到其他文件夹，或重命名 |
| 完成 | 开 | 勾选复选框 |
| 剪贴板 | 开 | 复制文本、链接或块引用 |
| 启动 | 开 | 打开仓库时 |
| 切换视图 | 关 | 打开笔记或切换标签页 |

多个操作同时发生时（例如创建笔记的同时也会打开它），只播放优先级最高的一个声音。
优先级：删除、创建、移动或重命名、完成、剪贴板、切换视图。

## 声音面板

点击右下角（状态栏）的音符图标，无需打开设置，即可静音、调节音量、切换主题或更改各操作的声音。静音时图标会变淡并带有斜线。
右键点击图标，或点击面板右上角的齿轮按钮，可直接进入设置。
移动端没有状态栏，请使用命令“**打开声音面板**”。另有切换静音的命令。

## 设置

- 全部静音、总音量和主题。
- 各操作的开关、声音、试听、音量，以及“使用主题的声音”按钮。切换主题后，为单个操作选择的声音会保留。
- 导入自己的音频（MP3、WAV、M4A/AAC、FLAC、WebM）。会转换为 MP3、截短到 3 秒，并保存到仓库内的文件夹（默认 `UI Sounds`），因此可同步到其他设备。
  无法导入 AIFF 和 CAF 文件，`/System/Library/Sounds` 中的 macOS 系统声音也属于这类格式。请先转换为 WAV，例如：
  `afconvert -f WAVE -d LEI16 /System/Library/Sounds/Glass.aiff Glass.wav`
  导入声音的使用权利需由你自行确认。

## 主题

- Standard

## 语言

设置、面板和命令会跟随 Obsidian 的界面语言显示。支持英语、日语、简体中文、繁体中文、韩语、法语、德语、西班牙语、葡萄牙语（巴西）、意大利语、印度尼西亚语、土耳其语、乌克兰语、越南语和俄语。其他语言显示为英语。
除英语和日语外，其他语言的翻译为 AI 草稿，欢迎提出改进建议。

## 许可

- 代码采用 MIT 许可证。**该许可证不适用于内置音效。**
- 内置音效来自 [Pixabay](https://pixabay.com/)，依据 [Pixabay Content License](https://pixabay.com/service/license-summary/) 使用。各音效的出处、作者和下载日期见 [sounds/CREDITS.md](sounds/CREDITS.md)。

## 开发

```sh
npm install
npm run sounds -- "<原始下载文件所在的文件夹>"   # 将原始文件转换到 sounds/（macOS：使用 afconvert）
npm run build
npm test
npm run lint
```

本仓库不保存原始下载文件，只保存 `sounds/` 中转换后的文件。
