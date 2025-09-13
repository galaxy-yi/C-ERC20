const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("=== 多签钱包操作演示 ===");
    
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
    
    // 演示1: 通过多签钱包铸造代币
    console.log("\n=== 演示1: 通过多签钱包铸造代币 ===");
    
    const mintAmount = ethers.parseUnits("1000", 18); // 铸造1000个代币
    const recipientAddress = recipient.address;
    
    console.log("铸造数量:", ethers.formatUnits(mintAmount, 18), "MTK");
    console.log("接收地址:", recipientAddress);
    
    // 编码mint函数调用数据
    const mintData = myToken.interface.encodeFunctionData("mint", [recipientAddress, mintAmount]);
    
    // 步骤1: 提交交易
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
    
    const txIndex = submitEvent ? multiSigWallet.interface.parseLog(submitEvent).args.txIndex : 0;
    console.log("交易索引:", txIndex.toString());
    
    // 步骤2: 多个所有者确认交易
    console.log("\n步骤2: 所有者确认交易");
    
    // owner1 确认
    console.log("owner1 确认交易...");
    const confirm1Tx = await multiSigWallet.connect(owner1).confirmTransaction(txIndex);
    await confirm1Tx.wait();
    
    // owner2 确认
    console.log("owner2 确认交易...");
    const confirm2Tx = await multiSigWallet.connect(owner2).confirmTransaction(txIndex);
    await confirm2Tx.wait();
    
    // 检查确认状态
    const transaction = await multiSigWallet.getTransaction(txIndex);
    console.log("当前确认数量:", transaction.numConfirmations.toString());
    console.log("需要确认数量:", deploymentInfo.multiSigWallet.requiredConfirmations);
    
    // 步骤3: 执行交易
    if (transaction.numConfirmations >= deploymentInfo.multiSigWallet.requiredConfirmations) {
        console.log("\n步骤3: 执行交易");
        const executeTx = await multiSigWallet.connect(deployer).executeTransaction(txIndex);
        await executeTx.wait();
        console.log("交易执行成功！");
        
        // 验证铸造结果
        const recipientBalance = await myToken.balanceOf(recipientAddress);
        console.log("接收者余额:", ethers.formatUnits(recipientBalance, 18), "MTK");
    } else {
        console.log("确认数量不足，需要更多所有者确认");
    }
    
    // 演示2: 查看多签钱包状态
    console.log("\n=== 演示2: 多签钱包状态 ===");
    
    const owners = await multiSigWallet.getOwners();
    const transactionCount = await multiSigWallet.getTransactionCount();
    
    console.log("所有者列表:");
    owners.forEach((owner, index) => {
        console.log(`  ${index + 1}. ${owner}`);
    });
    
    console.log("交易总数:", transactionCount.toString());
    
    // 显示最近的交易
    if (transactionCount > 0) {
        console.log("\n最近的交易:");
        const latestTx = await multiSigWallet.getTransaction(transactionCount - 1n);
        console.log("  目标地址:", latestTx.to);
        console.log("  执行状态:", latestTx.executed ? "已执行" : "未执行");
        console.log("  确认数量:", latestTx.numConfirmations.toString());
    }
    
    // 演示3: 代币合约状态
    console.log("\n=== 演示3: 代币合约状态 ===");
    
    const tokenName = await myToken.name();
    const tokenSymbol = await myToken.symbol();
    const totalSupply = await myToken.totalSupply();
    const version = await myToken.version();
    const multiSigAddress = await myToken.multiSigWallet();
    
    console.log("代币名称:", tokenName);
    console.log("代币符号:", tokenSymbol);
    console.log("总供应量:", ethers.formatUnits(totalSupply, 18), "MTK");
    console.log("合约版本:", version);
    console.log("多签钱包:", multiSigAddress);
    
    console.log("\n=== 操作指南 ===");
    console.log("1. 铸造代币: 需要通过多签钱包提交、确认、执行交易");
    console.log("2. 合约升级: 同样需要多签钱包的多重确认");
    console.log("3. 普通转账: 用户可以直接调用，无需多签确认");
    console.log("4. 多签钱包管理: 只有当前所有者可以修改多签钱包地址");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });