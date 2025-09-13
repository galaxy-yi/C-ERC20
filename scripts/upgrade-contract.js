const { ethers, upgrades } = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    console.log("开始升级MyToken合约...");
    
    // 读取部署信息
    const deploymentPath = path.join(__dirname, '..', 'deployment-info-upgradeable.json');
    if (!fs.existsSync(deploymentPath)) {
        throw new Error("未找到可升级合约的部署信息，请先部署可升级合约");
    }
    
    const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    const proxyAddress = deploymentInfo.proxyAddress;
    
    console.log("当前代理合约地址:", proxyAddress);
    console.log("当前实现合约地址:", deploymentInfo.implementationAddress);
    console.log("当前合约版本:", deploymentInfo.version);
    
    // 获取部署者账户
    const [deployer] = await ethers.getSigners();
    console.log("升级者地址:", deployer.address);
    
    // 获取新的合约工厂
    const MyTokenV2 = await ethers.getContractFactory("MyToken");
    
    console.log("\n验证升级兼容性...");
    
    // 升级合约
    console.log("正在升级合约...");
    const upgraded = await upgrades.upgradeProxy(proxyAddress, MyTokenV2);
    await upgraded.waitForDeployment();
    
    const newImplementationAddress = await upgrades.erc1967.getImplementationAddress(proxyAddress);
    
    console.log("\n✅ 升级成功!");
    console.log("代理合约地址:", proxyAddress, "(保持不变)");
    console.log("新实现合约地址:", newImplementationAddress);
    
    // 验证升级后的合约状态
    console.log("\n验证升级后的合约状态...");
    const name = await upgraded.name();
    const symbol = await upgraded.symbol();
    const totalSupply = await upgraded.totalSupply();
    const ownerAddress = await upgraded.owner();
    const newVersion = await upgraded.version();
    
    console.log("- 代币名称:", name);
    console.log("- 代币符号:", symbol);
    console.log("- 总供应量:", ethers.formatUnits(totalSupply, 18));
    console.log("- 合约所有者:", ownerAddress);
    console.log("- 新合约版本:", newVersion);
    
    // 更新部署信息
    const updatedDeploymentInfo = {
        ...deploymentInfo,
        implementationAddress: newImplementationAddress,
        previousImplementations: deploymentInfo.previousImplementations || [],
        lastUpgrade: {
            timestamp: new Date().toISOString(),
            blockNumber: await ethers.provider.getBlockNumber(),
            upgrader: deployer.address,
            previousImplementation: deploymentInfo.implementationAddress,
            newImplementation: newImplementationAddress,
            previousVersion: deploymentInfo.version,
            newVersion: newVersion
        },
        version: newVersion
    };
    
    // 添加之前的实现地址到历史记录
    updatedDeploymentInfo.previousImplementations.push({
        address: deploymentInfo.implementationAddress,
        version: deploymentInfo.version,
        upgradedAt: new Date().toISOString()
    });
    
    // 保存更新的部署信息
    fs.writeFileSync(deploymentPath, JSON.stringify(updatedDeploymentInfo, null, 2));
    console.log("\n部署信息已更新:", deploymentPath);
    
    console.log("\n🎉 合约升级完成!");
    console.log("\n📊 升级摘要:");
    console.log(`- 从版本 ${deploymentInfo.version} 升级到 ${newVersion}`);
    console.log(`- 实现合约从 ${deploymentInfo.implementationAddress} 更新到 ${newImplementationAddress}`);
    console.log(`- 代理合约地址保持不变: ${proxyAddress}`);
    
    return {
        proxy: upgraded,
        proxyAddress,
        oldImplementation: deploymentInfo.implementationAddress,
        newImplementation: newImplementationAddress,
        oldVersion: deploymentInfo.version,
        newVersion: newVersion
    };
}

// 如果直接运行此脚本
if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error("升级失败:", error);
            process.exit(1);
        });
}

module.exports = main;