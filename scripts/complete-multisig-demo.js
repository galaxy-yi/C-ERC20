const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("=== 完整多签钱包操作演示 ===");
    
    // 读取部署信息
    const deploymentInfoPath = path.join(__dirname, "..", "deployment-info-upgradeable.json");
    let deploymentInfo;
    
    try {
        const data = fs.readFileSync(deploymentInfoPath, "utf8");
        deploymentInfo = JSON.parse(data);
    } catch (error) {
        console.error("无法读取部署信息文件:", error.message);
        return;
    }
    
    if (!deploymentInfo.multiSigWallet) {
        console.error("未找到多签钱包信息，请先运行 deploy-multisig.js");
        return;
    }
    
    const [deployer, owner1, owner2, owner3, recipient] = await ethers.getSigners();
    
    // 连接合约
    const MultiSigWallet = await ethers.getContractFactory("MultiSigWallet");
    const multiSigWallet = MultiSigWallet.attach(deploymentInfo.multiSigWallet.address);
    
    const MyToken = await ethers.getContractFactory("MyToken");
    const myToken = MyToken.attach(deploymentInfo.proxyAddress);
    
    console.log("多签钱包地址:", deploymentInfo.multiSigWallet.address);
    console.log("代币合约地址:", deploymentInfo.proxyAddress);
    console.log("需要确认数量:", deploymentInfo.multiSigWallet.requiredConfirmations);
    
    // 检查是否有未执行的交易
    const transactionCount = await multiSigWallet.getTransactionCount();
    console.log("\n当前交易总数:", transactionCount.toString());
    
    let txIndex = 0;
    let needNewTransaction = true;
    
    if (transactionCount > 0) {
        // 检查最后一个交易的状态
        const lastTx = await multiSigWallet.getTransaction(transactionCount - 1n);
        if (!lastTx.executed) {
            console.log("发现未执行的交易，继续处理...");
            txIndex = transactionCount - 1n;
            needNewTransaction = false;
            
            console.log("交易详情:");
            console.log("  目标地址:", lastTx.to);
            console.log("  当前确认数:", lastTx.numConfirmations.toString());
            console.log("  需要确认数:", deploymentInfo.multiSigWallet.requiredConfirmations);
        }
    }
    
    if (needNewTransaction) {
        // 创建新的铸造交易
        console.log("\n=== 创建新的铸造交易 ===");
        
        const mintAmount = ethers.parseUnits("2000", 18); // 铸造2000个代币
        const recipientAddress = recipient.address;
        
        console.log("铸造数量:", ethers.formatUnits(mintAmount, 18), "MTK");
        console.log("接收地址:", recipientAddress);
        
        // 编码mint函数调用数据
        const mintData = myToken.interface.encodeFunctionData("mint", [recipientAddress, mintAmount]);
        
        // 提交交易
        console.log("\n步骤1: 提交铸造交易");
        const submitTx = await multiSigWallet.connect(deployer).submitTransaction(
            deploymentInfo.proxyAddress,
            0, // value
            mintData
        );
        const submitReceipt = await submitTx.wait();
        
        // 获取交易索引
        const submitEvent = submitReceipt.logs.find(log => {
            try {
                const parsed = multiSigWallet.interface.parseLog(log);
                return parsed.name === "SubmitTransaction";
            } catch {
                return false;
            }
        });
        
        txIndex = submitEvent ? multiSigWallet.interface.parseLog(submitEvent).args.txIndex : await multiSigWallet.getTransactionCount() - 1n;
        console.log("交易索引:", txIndex.toString());
    }
    
    // 获取当前交易状态
    let transaction = await multiSigWallet.getTransaction(txIndex);
    console.log("\n当前确认状态:");
    console.log("确认数量:", transaction.numConfirmations.toString(), "/", deploymentInfo.multiSigWallet.requiredConfirmations);
    
    // 检查每个所有者的确认状态
    const owners = deploymentInfo.multiSigWallet.owners;
    console.log("\n所有者确认状态:");
    for (let i = 0; i < owners.length; i++) {
        const isConfirmed = await multiSigWallet.isConfirmed(txIndex, owners[i]);
        console.log(`  ${owners[i]}: ${isConfirmed ? '✓ 已确认' : '✗ 未确认'}`);
    }
    
    // 如果确认数量不足，继续确认
    if (transaction.numConfirmations < deploymentInfo.multiSigWallet.requiredConfirmations) {
        console.log("\n=== 继续确认交易 ===");
        
        // 检查deployer是否已确认
        const deployerConfirmed = await multiSigWallet.isConfirmed(txIndex, deployer.address);
        if (!deployerConfirmed) {
            console.log("deployer 确认交易...");
            const confirmTx = await multiSigWallet.connect(deployer).confirmTransaction(txIndex);
            await confirmTx.wait();
        }
        
        // 检查owner1是否已确认
        const owner1Confirmed = await multiSigWallet.isConfirmed(txIndex, owner1.address);
        if (!owner1Confirmed) {
            console.log("owner1 确认交易...");
            const confirm1Tx = await multiSigWallet.connect(owner1).confirmTransaction(txIndex);
            await confirm1Tx.wait();
        }
        
        // 检查owner2是否已确认
        const owner2Confirmed = await multiSigWallet.isConfirmed(txIndex, owner2.address);
        if (!owner2Confirmed) {
            console.log("owner2 确认交易...");
            const confirm2Tx = await multiSigWallet.connect(owner2).confirmTransaction(txIndex);
            await confirm2Tx.wait();
        }
        
        // 检查owner3是否已确认
        const owner3Confirmed = await multiSigWallet.isConfirmed(txIndex, owner3.address);
        if (!owner3Confirmed) {
            console.log("owner3 确认交易...");
            const confirm3Tx = await multiSigWallet.connect(owner3).confirmTransaction(txIndex);
            await confirm3Tx.wait();
        }
        
        // 重新获取交易状态
        transaction = await multiSigWallet.getTransaction(txIndex);
        console.log("\n更新后的确认数量:", transaction.numConfirmations.toString());
    }
    
    // 执行交易
    if (transaction.numConfirmations >= deploymentInfo.multiSigWallet.requiredConfirmations && !transaction.executed) {
        console.log("\n=== 执行交易 ===");
        
        // 记录执行前的余额
        const recipientBalanceBefore = await myToken.balanceOf(recipient.address);
        console.log("执行前接收者余额:", ethers.formatUnits(recipientBalanceBefore, 18), "MTK");
        
        const executeTx = await multiSigWallet.connect(deployer).executeTransaction(txIndex);
        await executeTx.wait();
        console.log("交易执行成功！");
        
        // 验证执行结果
        const recipientBalanceAfter = await myToken.balanceOf(recipient.address);
        console.log("执行后接收者余额:", ethers.formatUnits(recipientBalanceAfter, 18), "MTK");
        
        const mintedAmount = recipientBalanceAfter - recipientBalanceBefore;
        console.log("成功铸造:", ethers.formatUnits(mintedAmount, 18), "MTK");
    } else if (transaction.executed) {
        console.log("\n交易已经执行过了");
    } else {
        console.log("\n确认数量仍然不足，无法执行交易");
    }
    
    // 最终状态报告
    console.log("\n=== 最终状态报告 ===");
    
    const finalTransactionCount = await multiSigWallet.getTransactionCount();
    const totalSupply = await myToken.totalSupply();
    const contractVersion = await myToken.version();
    
    console.log("多签钱包交易总数:", finalTransactionCount.toString());
    console.log("代币总供应量:", ethers.formatUnits(totalSupply, 18), "MTK");
    console.log("合约版本:", contractVersion);
    
    // 显示所有交易历史
    if (finalTransactionCount > 0) {
        console.log("\n=== 交易历史 ===");
        for (let i = 0; i < finalTransactionCount; i++) {
            const tx = await multiSigWallet.getTransaction(i);
            console.log(`交易 ${i}:`);
            console.log(`  目标: ${tx.to}`);
            console.log(`  状态: ${tx.executed ? '已执行' : '未执行'}`);
            console.log(`  确认: ${tx.numConfirmations}/${deploymentInfo.multiSigWallet.requiredConfirmations}`);
        }
    }
    
    console.log("\n=== 多签钱包权限总结 ===");
    console.log("✓ 铸造代币权限已转移到多签钱包");
    console.log("✓ 合约升级权限已转移到多签钱包");
    console.log("✓ 需要", deploymentInfo.multiSigWallet.requiredConfirmations, "个所有者确认才能执行关键操作");
    console.log("✓ 普通用户仍可自由转账和销毁自己的代币");
    console.log("✓ 多签钱包地址管理权限仍由原所有者控制");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });