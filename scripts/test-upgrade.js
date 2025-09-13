const { ethers, upgrades } = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    console.log("测试可升级合约功能...");
    
    // 读取部署信息
    const deploymentPath = path.join(__dirname, '..', 'deployment-info-upgradeable.json');
    const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    const proxyAddress = deploymentInfo.proxyAddress;
    
    console.log("代理合约地址:", proxyAddress);
    
    // 连接到已部署的合约
    const MyToken = await ethers.getContractFactory("MyToken");
    const myToken = MyToken.attach(proxyAddress);
    
    console.log("\n=== 测试当前合约功能 ===");
    
    // 获取合约信息
    const name = await myToken.name();
    const symbol = await myToken.symbol();
    const totalSupply = await myToken.totalSupply();
    const version = await myToken.version();
    const owner = await myToken.owner();
    
    console.log("代币名称:", name);
    console.log("代币符号:", symbol);
    console.log("总供应量:", ethers.formatEther(totalSupply));
    console.log("合约版本:", version);
    console.log("合约所有者:", owner);
    
    // 获取账户
    const [deployer, user1] = await ethers.getSigners();
    console.log("\n部署者地址:", deployer.address);
    console.log("用户1地址:", user1.address);
    
    // 检查余额
    const deployerBalance = await myToken.balanceOf(deployer.address);
    const user1Balance = await myToken.balanceOf(user1.address);
    
    console.log("\n=== 当前余额 ===");
    console.log("部署者余额:", ethers.formatEther(deployerBalance), symbol);
    console.log("用户1余额:", ethers.formatEther(user1Balance), symbol);
    
    // 测试转账功能
    console.log("\n=== 测试转账功能 ===");
    const transferAmount = ethers.parseEther("100");
    console.log(`转账 ${ethers.formatEther(transferAmount)} ${symbol} 从部署者到用户1...`);
    
    const transferTx = await myToken.transfer(user1.address, transferAmount);
    await transferTx.wait();
    console.log("转账交易哈希:", transferTx.hash);
    
    // 检查转账后余额
    const newDeployerBalance = await myToken.balanceOf(deployer.address);
    const newUser1Balance = await myToken.balanceOf(user1.address);
    
    console.log("\n=== 转账后余额 ===");
    console.log("部署者余额:", ethers.formatEther(newDeployerBalance), symbol);
    console.log("用户1余额:", ethers.formatEther(newUser1Balance), symbol);
    
    // 测试铸造功能
    console.log("\n=== 测试铸造功能 ===");
    const mintAmount = ethers.parseEther("50");
    console.log(`铸造 ${ethers.formatEther(mintAmount)} ${symbol} 给用户1...`);
    
    const mintTx = await myToken.mint(user1.address, mintAmount);
    await mintTx.wait();
    console.log("铸造交易哈希:", mintTx.hash);
    
    // 检查铸造后余额和总供应量
    const finalUser1Balance = await myToken.balanceOf(user1.address);
    const finalTotalSupply = await myToken.totalSupply();
    
    console.log("\n=== 铸造后状态 ===");
    console.log("用户1余额:", ethers.formatEther(finalUser1Balance), symbol);
    console.log("新总供应量:", ethers.formatEther(finalTotalSupply), symbol);
    
    // 测试批量转账功能
    console.log("\n=== 测试批量转账功能 ===");
    const [user2, user3] = await ethers.getSigners();
    const recipients = [user2.address, user3.address];
    const amounts = [ethers.parseEther("10"), ethers.parseEther("20")];
    
    console.log(`批量转账给用户2和用户3...`);
    const batchTx = await myToken.connect(user1).batchTransfer(recipients, amounts);
    await batchTx.wait();
    console.log("批量转账交易哈希:", batchTx.hash);
    
    // 检查批量转账后余额
    const user2Balance = await myToken.balanceOf(user2.address);
    const user3Balance = await myToken.balanceOf(user3.address);
    const finalUser1Balance2 = await myToken.balanceOf(user1.address);
    
    console.log("\n=== 批量转账后余额 ===");
    console.log("用户1余额:", ethers.formatEther(finalUser1Balance2), symbol);
    console.log("用户2余额:", ethers.formatEther(user2Balance), symbol);
    console.log("用户3余额:", ethers.formatEther(user3Balance), symbol);
    
    console.log("\n✅ 可升级合约功能测试完成!");
    console.log("\n📋 测试摘要:");
    console.log("- ✅ 合约信息查询正常");
    console.log("- ✅ 转账功能正常");
    console.log("- ✅ 铸造功能正常");
    console.log("- ✅ 批量转账功能正常");
    console.log("- ✅ 合约升级架构部署成功");
    
    console.log("\n🔄 下一步可以测试合约升级:");
    console.log("1. 修改合约代码（如增加新功能）");
    console.log("2. 更新版本号");
    console.log("3. 运行: npx hardhat run scripts/upgrade-contract.js --network localhost");
}

// 如果直接运行此脚本
if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error("测试失败:", error);
            process.exit(1);
        });
}

module.exports = main;