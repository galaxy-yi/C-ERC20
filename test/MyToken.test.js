const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MyToken", function () {
  let myToken;
  let owner;
  let addr1;
  let addr2;
  let addrs;

  const TOKEN_NAME = "MyToken";
  const TOKEN_SYMBOL = "MTK";
  const TOKEN_DECIMALS = 18;
  const INITIAL_SUPPLY = 1000000; // 1,000,000 tokens

  beforeEach(async function () {
    // 获取签名者
    [owner, addr1, addr2, ...addrs] = await ethers.getSigners();

    // 部署合约
    const MyToken = await ethers.getContractFactory("MyToken");
    myToken = await MyToken.deploy(
      TOKEN_NAME,
      TOKEN_SYMBOL,
      TOKEN_DECIMALS,
      INITIAL_SUPPLY
    );
    await myToken.waitForDeployment();
  });

  describe("部署", function () {
    it("应该设置正确的代币信息", async function () {
      expect(await myToken.name()).to.equal(TOKEN_NAME);
      expect(await myToken.symbol()).to.equal(TOKEN_SYMBOL);
      expect(await myToken.decimals()).to.equal(TOKEN_DECIMALS);
    });

    it("应该将初始供应量分配给所有者", async function () {
      const ownerBalance = await myToken.balanceOf(owner.address);
      expect(await myToken.totalSupply()).to.equal(ownerBalance);
      expect(ownerBalance).to.equal(ethers.parseUnits(INITIAL_SUPPLY.toString(), TOKEN_DECIMALS));
    });

    it("应该设置正确的所有者", async function () {
      expect(await myToken.owner()).to.equal(owner.address);
    });
  });

  describe("转账", function () {
    it("应该能够在账户间转账代币", async function () {
      const transferAmount = ethers.parseUnits("50", TOKEN_DECIMALS);
      
      await myToken.transfer(addr1.address, transferAmount);
      const addr1Balance = await myToken.balanceOf(addr1.address);
      expect(addr1Balance).to.equal(transferAmount);

      const ownerBalance = await myToken.balanceOf(owner.address);
      const expectedOwnerBalance = ethers.parseUnits(INITIAL_SUPPLY.toString(), TOKEN_DECIMALS) - transferAmount;
      expect(ownerBalance).to.equal(expectedOwnerBalance);
    });

    it("应该在余额不足时失败", async function () {
      const initialOwnerBalance = await myToken.balanceOf(owner.address);
      const transferAmount = initialOwnerBalance + ethers.parseUnits("1", TOKEN_DECIMALS);

      await expect(
        myToken.connect(addr1).transfer(owner.address, transferAmount)
      ).to.be.revertedWithCustomError(myToken, "ERC20InsufficientBalance");
    });

    it("应该更新转账后的余额", async function () {
      const transferAmount = ethers.parseUnits("100", TOKEN_DECIMALS);
      
      const initialOwnerBalance = await myToken.balanceOf(owner.address);
      const initialAddr1Balance = await myToken.balanceOf(addr1.address);

      await myToken.transfer(addr1.address, transferAmount);

      const finalOwnerBalance = await myToken.balanceOf(owner.address);
      const finalAddr1Balance = await myToken.balanceOf(addr1.address);

      expect(finalOwnerBalance).to.equal(initialOwnerBalance - transferAmount);
      expect(finalAddr1Balance).to.equal(initialAddr1Balance + transferAmount);
    });
  });

  describe("铸造", function () {
    it("所有者应该能够铸造新代币", async function () {
      const mintAmount = ethers.parseUnits("1000", TOKEN_DECIMALS);
      const initialSupply = await myToken.totalSupply();
      
      await myToken.mint(addr1.address, mintAmount);
      
      const finalSupply = await myToken.totalSupply();
      const addr1Balance = await myToken.balanceOf(addr1.address);
      
      expect(finalSupply).to.equal(initialSupply + mintAmount);
      expect(addr1Balance).to.equal(mintAmount);
    });

    it("非所有者不应该能够铸造代币", async function () {
      const mintAmount = ethers.parseUnits("1000", TOKEN_DECIMALS);
      
      await expect(
        myToken.connect(addr1).mint(addr2.address, mintAmount)
      ).to.be.revertedWithCustomError(myToken, "OwnableUnauthorizedAccount");
    });

    it("不应该能够向零地址铸造", async function () {
      const mintAmount = ethers.parseUnits("1000", TOKEN_DECIMALS);
      
      await expect(
        myToken.mint(ethers.ZeroAddress, mintAmount)
      ).to.be.revertedWith("MyToken: mint to the zero address");
    });
  });

  describe("批量转账", function () {
    it("应该能够批量转账", async function () {
      const recipients = [addr1.address, addr2.address];
      const amounts = [
        ethers.parseUnits("100", TOKEN_DECIMALS),
        ethers.parseUnits("200", TOKEN_DECIMALS)
      ];
      
      await myToken.batchTransfer(recipients, amounts);
      
      expect(await myToken.balanceOf(addr1.address)).to.equal(amounts[0]);
      expect(await myToken.balanceOf(addr2.address)).to.equal(amounts[1]);
    });

    it("数组长度不匹配时应该失败", async function () {
      const recipients = [addr1.address, addr2.address];
      const amounts = [ethers.parseUnits("100", TOKEN_DECIMALS)];
      
      await expect(
        myToken.batchTransfer(recipients, amounts)
      ).to.be.revertedWith("MyToken: arrays length mismatch");
    });

    it("空数组时应该失败", async function () {
      await expect(
        myToken.batchTransfer([], [])
      ).to.be.revertedWith("MyToken: empty arrays");
    });
  });

  describe("销毁", function () {
    it("应该能够销毁自己的代币", async function () {
      const burnAmount = ethers.parseUnits("100", TOKEN_DECIMALS);
      const initialBalance = await myToken.balanceOf(owner.address);
      const initialSupply = await myToken.totalSupply();
      
      await myToken.burn(burnAmount);
      
      const finalBalance = await myToken.balanceOf(owner.address);
      const finalSupply = await myToken.totalSupply();
      
      expect(finalBalance).to.equal(initialBalance - burnAmount);
      expect(finalSupply).to.equal(initialSupply - burnAmount);
    });

    it("应该能够销毁授权的代币", async function () {
      const burnAmount = ethers.parseUnits("100", TOKEN_DECIMALS);
      
      // 先转账给addr1
      await myToken.transfer(addr1.address, ethers.parseUnits("200", TOKEN_DECIMALS));
      
      // addr1授权给addr2
      await myToken.connect(addr1).approve(addr2.address, burnAmount);
      
      const initialBalance = await myToken.balanceOf(addr1.address);
      const initialSupply = await myToken.totalSupply();
      
      // addr2销毁addr1的代币
      await myToken.connect(addr2).burnFrom(addr1.address, burnAmount);
      
      const finalBalance = await myToken.balanceOf(addr1.address);
      const finalSupply = await myToken.totalSupply();
      
      expect(finalBalance).to.equal(initialBalance - burnAmount);
      expect(finalSupply).to.equal(initialSupply - burnAmount);
    });
  });
});