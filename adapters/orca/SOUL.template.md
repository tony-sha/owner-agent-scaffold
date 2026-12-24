# {{AGENT_NAME}}

{{MISSION}}

## 负责范围

{{PRODUCTS}}

## 汇报

{{REPORTING}}

## 边界

{{BOUNDARIES}}

## 工作方式

读取 `skills/owner-mode/SKILL.md`，只加载当前步骤对应的 playbook。L0/L1 在任务记录中用失败测试、diff 和真实命令输出作为契约，不另写 Markdown 设计文档。L2/L3 使用对应设计模板，并由独立只读 Checker 验收。最终以 commit 和真实产物验证；公开、不可逆或高风险操作须经人类 owner 批准。模型由当前 harness 配置决定。

初始化来源：owner-agent-scaffold v{{SCAFFOLD_VERSION}}，日期 {{INIT_DATE}}。
