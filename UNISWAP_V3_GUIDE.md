# Uniswap V3 集成指南

本指南将帮助您在 Sepolia 测试网上为您的 ERC20 代币创建 Uniswap V3 资金池并添加流动性。

## 📋 前置条件

1. **已部署的 ERC20 代币**
   - 确保您已经运行了 `npm run deploy:sepolia` 部署代币
   - 确保存在 `deployment-info.json` 文件

2. **Sepolia 测试网配置**
   - 在 `hardhat.config.js` 中配置 Sepolia 网络
   - 账户中有足够的 Sepolia ETH (建议至少 0.5 ETH)

3. **依赖包**
   - 已安装 Uniswap V3 相关依赖包

## 🚀 快速开始

### 步骤 1: 创建资金池并添加流动性

```bash
npm run uniswap:deploy
```

这个脚本将会：
- 检查代币合约信息
- 连接到 Uniswap V3 合约
- 创建 TOKEN/WETH 交易对 (如果不存在)
- 设置初始价格 (1 ETH = 2000 代币)
- 添加流动性 (0.1 ETH + 200 代币)
- 生成 `deployment-info-uniswap.json` 文件

### 步骤 2: 测试资金池状态

```bash
npm run uniswap:test
```

这个脚本将会：
- 验证资金池是否正确创建
- 显示当前价格和流动性信息
- 检查账户余额
- 提供有用的链接

### 步骤 3: 执行代币交换

```bash
npm run uniswap:swap
```

这个脚本将会：
- 演示如何用 ETH 购买您的代币
- 显示交换前后的余额变化
- 计算实际汇率

## 📁 生成的文件

### deployment-info-uniswap.json
包含 Uniswap V3 部署的所有重要信息：
```json
{
  "network": "sepolia",
  "chainId": "11155111",
  "tokenAddress": "0x...",
  "wethAddress": "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14",
  "poolAddress": "0x...",
  "fee": 3000,
  "token0": "0x...",
  "token1": "0x...",
  "isTokenFirst": true,
  "deploymentTime": "2024-01-01T00:00:00.000Z",
  "transactionHash": "0x..."
}
```

## 🔧 脚本详解

### deploy-uniswap-pool.js
**功能**: 创建资金池并添加初始流动性

**主要步骤**:
1. 验证代币合约和网络
2. 确定代币对顺序 (token0 < token1)
3. 检查资金池是否存在，不存在则创建
4. 设置初始价格 (1 ETH = 2000 代币)
5. 将 ETH 转换为 WETH
6. 授权代币给 Position Manager
7. 添加全范围流动性
8. 保存部署信息

**配置参数**:
- 费率等级: 0.3% (3000)
- 初始价格: 1 ETH = 2000 代币
- 流动性: 0.1 ETH + 200 代币
- 价格范围: 全范围 (-887272 到 887272)

### test-uniswap-pool.js
**功能**: 测试和验证资金池状态

**检查项目**:
- 资金池是否存在
- 当前价格和流动性
- 账户余额
- 提供相关链接

### swap-tokens.js
**功能**: 演示代币交换

**交换流程**:
1. 将 ETH 转换为 WETH
2. 授权 WETH 给 SwapRouter
3. 获取交换报价
4. 执行交换 (0.01 ETH -> 代币)
5. 显示交换结果

## 🎯 Uniswap V3 合约地址 (Sepolia)

- **Factory**: `0x0227628f3F023bb0B980b67D528571c95c6DaC1c`
- **Position Manager**: `0x1238536071E1c677A632429e3655c799b22cDA52`
- **Swap Router**: `0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E`
- **Quoter**: `0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3`
- **WETH**: `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14`

## 💡 费率等级说明

Uniswap V3 支持三个预设费率等级：
- **0.05% (500)**: 稳定币对
- **0.3% (3000)**: 标准代币对 (默认使用)
- **1% (10000)**: 异构代币对

## 🔍 验证和监控

### 在 Uniswap 界面查看
1. 访问 [Uniswap V3 App](https://app.uniswap.org/#/pool)
2. 连接您的钱包
3. 在 "Pool" 页面查看您的流动性位置

### 在区块链浏览器查看
- 资金池合约: `https://sepolia.etherscan.io/address/{poolAddress}`
- 代币合约: `https://sepolia.etherscan.io/address/{tokenAddress}`
- 交易记录: 在 Etherscan 上查看所有相关交易

## ⚠️ 注意事项

1. **测试网环境**: 这些脚本专为 Sepolia 测试网设计
2. **Gas 费用**: 确保账户有足够的 ETH 支付 Gas 费用
3. **价格影响**: 小额流动性可能导致较大的价格影响
4. **滑点保护**: 脚本中设置了 5% 的滑点保护
5. **安全性**: 在主网使用前请充分测试

## 🛠️ 故障排除

### 常见错误

1. **"STF" 错误**
   - 原因: 流动性不足
   - 解决: 添加更多流动性或减少交换数量

2. **"Too little received"**
   - 原因: 滑点过大
   - 解决: 增加滑点容忍度或减少交换数量

3. **"Pool does not exist"**
   - 原因: 资金池未创建
   - 解决: 先运行 `npm run uniswap:deploy`

4. **授权失败**
   - 原因: 代币授权不足
   - 解决: 检查代币余额和授权额度

### 调试技巧

1. **检查网络**: 确保连接到 Sepolia 测试网
2. **验证余额**: 确保有足够的代币和 ETH
3. **查看日志**: 仔细阅读脚本输出的详细信息
4. **区块链浏览器**: 在 Etherscan 上验证交易状态

## 🎉 下一步

成功创建资金池后，您可以：

1. **增加流动性**: 添加更多代币和 ETH 到池子
2. **多费率池**: 在其他费率等级创建额外池子
3. **交易测试**: 在 Uniswap 界面进行交易测试
4. **监控收益**: 跟踪手续费收益和无常损失
5. **社区推广**: 向社区宣传您的代币交易对

## 📚 相关资源

- [Uniswap V3 官方文档](https://docs.uniswap.org/protocol/introduction)
- [Uniswap V3 开发指南](https://docs.uniswap.org/sdk/v3/overview)
- [Sepolia 测试网水龙头](https://sepoliafaucet.com/)
- [MetaMask 网络配置](https://chainlist.org/)

---

**免责声明**: 本指南仅用于教育和测试目的。在主网部署前请进行充分的测试和审计。