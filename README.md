# MyToken ERC20 合约项目

这是一个基于Hardhat的ERC20代币合约项目，支持转账和铸造功能。

## 项目结构

```
C-ERC20/
├── contracts/
│   └── MyToken.sol          # ERC20代币合约
├── scripts/
│   ├── deploy.js            # 部署脚本
│   └── deploy-simple.js     # 简化部署脚本
├── test/
│   └── MyToken.test.js      # 单元测试
├── hardhat.config.js        # Hardhat配置文件
└── package.json             # 项目依赖
```

## 合约功能

### MyToken.sol
- **基础ERC20功能**: 转账、余额查询、授权等
- **铸造功能**: 只有合约所有者可以铸造新代币
- **批量转账**: 支持一次性向多个地址转账
- **销毁功能**: 支持销毁代币和授权销毁
- **所有权管理**: 基于OpenZeppelin的Ownable合约

## 已完成的工作

✅ **项目初始化**
- 创建了Hardhat项目结构
- 配置了Solidity编译器（0.8.20版本）
- 安装了OpenZeppelin合约库

✅ **智能合约开发**
- 实现了完整的ERC20代币合约
- 支持转账、铸造、批量转账、销毁等功能
- 添加了详细的中文注释

✅ **编译成功**
- 合约已成功编译，无语法错误
- 生成了artifacts和cache文件

✅ **测试文件**
- 创建了完整的单元测试文件
- 包含部署、转账、铸造、批量转账、销毁等测试用例

✅ **部署脚本**
- 创建了详细的部署脚本
- 支持本地网络和测试网络部署

## 可用的NPM脚本

```bash
# 编译合约
npm run compile

# 运行测试
npm run test

# 启动本地网络
npm run node

# 部署到本地网络
npm run deploy:local

# 部署到Sepolia测试网
npm run deploy:sepolia

# 清理编译文件
npm run clean

# 提取合约ABI到单独文件
npm run extract-abi
```

## ABI (应用程序二进制接口)

项目中的 ABI 文件位置：
- **编译后的完整文件**: `artifacts/contracts/MyToken.sol/MyToken.json`
- **提取的纯 ABI**: `abi/MyToken.json` (运行 `npm run extract-abi` 生成)

### 合约方法
- `balanceOf(address)` - 查询账户余额
- `totalSupply()` - 查询总供应量
- `transfer(address, uint256)` - 转账
- `approve(address, uint256)` - 授权
- `mint(address, uint256)` - 铸造代币 (仅所有者)
- `burn(uint256)` - 销毁代币
- `batchTransfer(address[], uint256[])` - 批量转账

### 在其他语言中使用 ABI
```go
// Go 语言示例
abi, err := os.ReadFile("abi/MyToken.json")
if err != nil {
    log.Fatal(err)
}
// 使用 go-ethereum 库加载 ABI
```

```javascript
// JavaScript 示例
const abi = require('./abi/MyToken.json');
const contract = new ethers.Contract(contractAddress, abi, provider);
```

## 下一步工作

🔄 **需要完成的任务**:
1. 安装缺失的ethers依赖包
2. 运行单元测试验证合约功能
3. 部署合约到本地测试网络
4. 配置测试网络部署参数

## 使用说明

### 1. 安装依赖
```bash
npm install
```

### 2. 编译合约
```bash
npm run compile
```

### 3. 运行测试
```bash
npm run test
```

### 4. 启动本地网络
```bash
npm run node
```

### 5. 部署合约
```bash
# 部署到本地网络
npm run deploy:local

# 或部署到Sepolia测试网（需要配置私钥）
npm run deploy:sepolia
```

## 代币参数

- **名称**: MyToken
- **符号**: MTK
- **精度**: 18位小数
- **初始供应量**: 1,000,000 MTK

## 注意事项

1. 部署到测试网络前，需要在`hardhat.config.js`中配置Infura项目ID和私钥
2. 确保部署账户有足够的ETH支付gas费用
3. 合约所有者拥有铸造新代币的权限
4. 建议在主网部署前进行充分的测试

## 技术栈

- **Solidity**: ^0.8.20
- **Hardhat**: ^2.22.0
- **OpenZeppelin**: ^5.0.0
- **Node.js**: 20.19.3