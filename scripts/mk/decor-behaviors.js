var raceLog = {
	items: [],
	data: {total: {all: 0}},

	reset: function() {
		this.enabled = false;
		this.items = [];
		this.data = {total: {all: 0}};
		delete oPlayers[0].autoplay;
	},

	addTotal: function() {
		this.data.total.all++;
	},

	addTotalSpot: function(spot) {
		this.data[spot] ??= {}; // creates spot
		this.data[spot].total ??= 0; // creates total at spot
		this.data[spot].total++; // inc total at spot
	},

	getTotalSpot: function(spot) {
		return this.data[spot].total;
	},

	addItemSpot: function(spot, item) {
		this.data[spot] ??= {}; // creates spot
		this.data[spot][item] ??= 0; // creates item at this spot
		this.data[spot][item]++; // inc item at this spot
	},

	getItemSpot: function(spot, item) {
		return this.data[spot][item] ?? 0;
	},

	addItemTotal: function(item) {
		this.data.total[item] ??= 0; // creates total for item
		this.data.total[item]++; // inc total for item
	},

	getItemTotal: function(item) {
		return this.data.total[item] ??= 0;
	},

	getDefinedItemAtSpot: function(spot) {
		const itemNames = {};

		for (const key in this.data[spot]) 
			if (key !== "total")
				itemNames[key] = true;

		return itemNames;
	}
};

for (var i=0;i<itemTypes.length;i++)
	items[itemTypes[i]] = [];
var decorBehaviors = {
	taupe:{
		spin: 20,
		init:function(decorData,i,iG) {
			if (decorData.length > 3) return;
			decorData[3] = 0;
			decorData[4] = (iG%2) ? 9:0;
		},
		shouldCollide: function(decorData) {
			return decorData[3] < 10;
		},
		move:function(decorData) {
			decorData[4]++;
			if (decorData[4] >= 0) {
				if (decorData[4]) {
					decorData[3] += (decorData[4]<4) ? 2:-1;
					if (decorData[4] == 10) {
						decorData[4] = -20;
						decorData[3] = 10;
						for (var j=0;j<oPlayers.length;j++)
							decorData[2][j].img.style.display = "none";
					}
				}
				else {
					for (var j=0;j<oPlayers.length;j++)
						decorData[2][j].img.style.display = "block";
					decorData[3] = 0;
				}
			}
		}
	},
	poisson:{
		spin: 20,
		movable:true,
		preinit:function(decorsData,$this) {
			$this.scope = {
				limite: new Array()
			};
			for (var i=0;i<decorsData.length;i++)
				$this.scope.limite[i] = [0,0];
		},
		init:function(decorData,i,iG) {
			if (decorData.length > 3) return;
			var pos1 = [3,0];
			var pos2 = [-1,1];
			decorData[3] = pos1[iG%2];
			decorData[4] = pos2[iG%2];
		},
		move:function(decorData,i,iG,scope) {
			decorData[3] += decorData[4];
			if (decorData[3]) {
				if (decorData[3] == 3) {
					decorData[4] = -1;
					var drift = scope.limite[i] || (scope.limite[i] = [0,0]);
					for (var j=0;j<2;j++) {
						var rng = oPlayers[0].cpu ? Math.random() : (10000*Math.abs(Math.sin(timer+j)))%1;
						var o = Math.floor(9*rng)-4;
						if (Math.abs(drift[j]+o) > 10)
							o = -o;
						drift[j] += o;
						decorData[j] += o;
					}
				}
			}
			else
				decorData[4] = 1;
		}
	},
	cheepcheep:{
		spin: 20,
		movable:true,
		preinit:function(decorsData,$this) {
			this.preinit = decorBehaviors.poisson.preinit.bind(this);
			this.init = decorBehaviors.poisson.init.bind(this);
			this.move_ = decorBehaviors.poisson.move.bind(this);
			this.preinit(decorsData,$this);
		},
		move: function(decorData,i,iG,$this) {
			this.move_(decorData,i,iG,$this);
			if (decorData[3]%3 == 0) {
				for (var j=0;j<oPlayers.length;j++)
					decorData[2][j].setState(decorData[3] ? 1:0);
			}
		}
	},
	plante:{
		spin: 20,
		init:function(decorData,i,iG) {
			if (decorData.length > 3) return;
			decorData[3] = undefined;
			decorData[4] = (1+iG*2)%8;
		},
		move:function(decorData) {
			decorData[4]++;
			if (decorData[4] == 4) {
				for (var j=0;j<oPlayers.length;j++)
					decorData[2][j].setState(1);
			}
			else if (decorData[4] == 8) {
				for (var j=0;j<oPlayers.length;j++)
					decorData[2][j].setState(0);
				decorData[4] = 0;
			}
		}
	},
	thwomp:{
		spin: 20,
		init: function(decorData,i,iG) {
			if (decorData.length > 3) return;
			var pos1 = [20,0];
			var pos2 = [0,10];
			decorData[3] = pos1[iG%2];
			decorData[4] = pos2[iG%2];
		},
		move: function(decorData) {
			if (decorData[4] < 0) {
				decorData[4]++;
				if (!decorData[4]) {
					decorData[4] = -1;
					if (decorData[3] < 20)
						decorData[3] += 2;
					else
						decorData[4] = 20;
				}
			}
			else if (decorData[4])
				decorData[4]--;
			else {
				decorData[3] -= 8;
				if (decorData[3] < 0) {
					decorData[3] = 0;
					decorData[4] = -15;
				}
			}
		}
	},
	spectre:{
		spin: 20,
		init:function(decorData,i,iG) {
			decorBehaviors.thwomp.init(decorData,i,iG);
		},
		move:function(decorData) {
			decorBehaviors.thwomp.move(decorData);
		}
	},
	tree:{
		hidable:true,
		hitbox:4,
		unbreaking:true,
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 50;
				decorData[2][j].h = 100;
				decorData[2][j].z = 0.12;
			}
		}
	},
	crabe:{
		spin: 20,
		movable:true,
		transparent:true,
		preinit:function(decorsData) {
			if (course == "BB")
				this.dodgable = true;
		},
		init:function(decorData,i,iG) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 3;
				decorData[2][j].h = 30;
				decorData[2][j].w = decorData[2][j].h*16/17;
			}
			if (decorData[4] == undefined)
				decorData[4] = (10000*Math.sin(iG+1))%Math.PI;
			var initPos = decorData[5];
			if (initPos == undefined)
				initPos = (iG*137)%400;
			decorData[5] = 0;
			while (decorData[5] != initPos)
				this.move(decorData);
		},
		hSpeed: 0.7,
		handleState: function(decorData,x) {
			x %= 16;
			if (x == 0) {
				for (var j=0;j<strPlayer.length;j++)
					decorData[2][j].setState(0);
			}
			else if ((x == 4) || (x == 12)) {
				for (var j=0;j<strPlayer.length;j++)
					decorData[2][j].setState(1);
			}
			else if (x == 8) {
				for (var j=0;j<strPlayer.length;j++)
					decorData[2][j].setState(2);
			}
		},
		move:function(decorData) {
			var x = decorData[5]+50;
			var e = Math.min(x%100,99-(x%100));
			if (e >= 5) {
				var dirX = this.hSpeed*Math.cos(decorData[4]), dirY = this.hSpeed*Math.sin(decorData[4]);
				if (e < 8) {
					dirX *= 0.5;
					dirY *= 0.5;
				}
				this.handleState(decorData,x);
				if ((x%200) < 100) {
					decorData[0] += dirX;
					decorData[1] += dirY;
				}
				else {
					decorData[0] -= dirX;
					decorData[1] -= dirY;
				}
			}
			decorData[5]++;
			if (decorData[5] >= 400)
				decorData[5] = 0;
		}
	},
	goomba:{
		spin: 20,
		movable:true,
		transparent:true,
		dodgable:true,
		preinit:function(decorsData) {
			this.init_ = decorBehaviors.crabe.init.bind(this);
			this.move = decorBehaviors.crabe.move.bind(this);
		},
		init:function(decorData,i,iG) {
			this.init_(decorData,i,iG);
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 2;
				decorData[2][j].w = 32;
				decorData[2][j].h = 36;
			}
		},
		handleState: function(decorData,x) {
			x %= 8;
			if (x == 0) {
				for (var j=0;j<strPlayer.length;j++)
					decorData[2][j].setState(0);
			}
			else if (x == 4) {
				for (var j=0;j<strPlayer.length;j++)
					decorData[2][j].setState(1);
			}
		},
		hSpeed:0.3
	},
	firesnake:{
		spin: 42,
		minSpeedToSpin:3.2,
		unbreaking:true,
		movable:true,
		transparent:true,
		dodgable:true,
		hitbox:6,
		hitboxH:7,
		init:function(decorData,i,iG) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 3;
				decorData[2][j].img.style.display = "none";
			}
			decorData[3] = 10;
			if (!decorData[4])
				decorData[4] = (1+50*iG)%280;
			if (!decorData[5])
				decorData[5] = 0;
			if (!decorData[6])
				decorData[6] = 0;
			decorData[7] = [decorData[0],decorData[1]];
			decorData[8] = [decorData[0],decorData[1]];
			decorData[9] = [decorData[0],decorData[1]];
			decorData[0] = -10;
			decorData[1] = -10;
		},
		move:function(decorData,i,iG) {
			var rSeed = timer+iG;
			if (oPlayers[0].cpu)
				rSeed = 10000*Math.random();
			switch (decorData[5]) {
			case 0:
				decorData[4]--;
				if (decorData[4] <= 0) {
					for (var j=0;j<strPlayer.length;j++)
						decorData[2][j].img.style.display = "block";
					decorData[0] = decorData[7][0] + 10*Math.sin(rSeed);
					decorData[1] = decorData[7][1] + 10*Math.sin(rSeed+1);
					decorData[8][0] = decorData[0];
					decorData[8][1] = decorData[1];
					decorData[9][0] = decorData[0] + 10*Math.sin(rSeed+2);
					decorData[9][1] = decorData[1] + 10*Math.sin(rSeed+3);
					decorData[3] = 50;
					decorData[5] = 1;
				}
				break;
			case 1:
				decorData[3] -= 4;
				if (decorData[3] <= 0) {
					decorData[3] = 0;
					decorData[4] = 20;
					decorData[5] = 2;
					decorData[6] = 5;
					for (var j=0;j<strPlayer.length;j++)
						decorData[2][j].setState(1);
				}
				var l = decorData[3]/40;
				decorData[9][0] += l*(decorData[8][0]-decorData[9][0]);
				decorData[9][1] += l*(decorData[8][1]-decorData[9][1]);
				decorData[0] = decorData[9][0];
				decorData[1] = decorData[9][1];
				break;
			case 2:
				var x = (18-decorData[4])/18;
				if (x >= 0) {
					var e = (iG%2)?1:-1;
					decorData[0] = decorData[9][0] - 4*x*e*Math.cos(4*x) + x*Math.sin(rSeed);
					decorData[1] = decorData[9][1] - 4*x*e*Math.sin(4*x) + x*Math.sin(rSeed+1);
					decorData[3] = Math.max(1.2*Math.sin(4*x) + x*0.3*Math.sin(rSeed+1), 0);
					if (decorData[4]%6 == 3) {
						for (var j=0;j<strPlayer.length;j++)
							decorData[2][j].setState(3-decorData[2][j].getState());
					}
				}
				decorData[4]--;
				if (decorData[4] <= 0) {
					decorData[5] = 3;
					decorData[8][0] = decorData[0];
					decorData[8][1] = decorData[1];
					decorData[4] = 0;
					decorData[9][0] = decorData[7][0] + 10*Math.sin(rSeed);
					decorData[9][1] = decorData[7][1] + 10*Math.sin(rSeed+1);
				}
				break;
			case 3:
				var tf = 20;
				decorData[4]++;
				var l = Math.min(decorData[4]/tf, 1);
				decorData[0] = decorData[8][0] + l*(decorData[9][0]-decorData[8][0]);
				decorData[1] = decorData[8][1] + l*(decorData[9][1]-decorData[8][1]);
				decorData[3] = 30*l*(1-l);
				if (l == 1) {
					decorData[6]--;
					if (decorData[6] <= 0) {
						decorData[5] = 4;
						decorData[4] = 1;
					}
					else {
						decorData[5] = 2;
						decorData[4] = 20;
						decorData[5] = 2;
					}
				}
				break;
			case 4:
				decorData[4] -= 0.2;
				if (decorData[4] < 0) {
					for (var j=0;j<strPlayer.length;j++) {
						decorData[2][j].img.style.display = "none";
						decorData[2][j].img.style.opacity = 1;
						decorData[2][j].setState(0);
					}
					decorData[0] = -10;
					decorData[1] = -10;
					decorData[4] = 50;
					decorData[5] = 0;
					decorData[6] = 0;
				}
				else {
					for (var j=0;j<strPlayer.length;j++)
						decorData[2][j].img.style.opacity = decorData[4];
				}
				break;
			}
		}
	},
	fireplant:{
		hitbox:7,
		unbreaking:true,
		preinit:function() {
			var lMap = this.ctx.lMap;
			if (!lMap.decor.fireball)
				lMap.decor.fireball = new Array();
			this.linkedSprite = {
				type: "fireball",
				start: lMap.decor.fireball.length
			};
			for (var i=0;i<lMap.decor[this.type].length;i++)
				lMap.decor.fireball.push([-10000,-10000]);
			this.linkedSprite.end = lMap.decor.fireball.length;
		},
		init:function(decorData,i,iG) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 4;
				decorData[2][j].w = 54;
				decorData[2][j].h = decorData[2][j].w*40/24;
				decorData[2][j].z = 0.16;
			}
			if (decorData[4] == undefined)
				decorData[4] = (10000*Math.sin(iG+1))%(2*Math.PI);
			if (decorData[5] == undefined)
				decorData[5] = iG*17%65;
			decorData[6] = decorData[4];
			decorData[7] = 0;
		},
		initcustom:function(lMap) {
			initCustomDecorSprites(this, lMap);
		},
		move:function(decorData,i) {
			var lMap = this.ctx.lMap;
			decorData[5]--;
			decorData[4] = decorData[6] + 0.5*Math.sin(decorData[7]);
			decorData[7] += 0.05;
			decorData[7] %= (2*Math.PI);
			if (decorData[5] == -1) {
				for (var j=0;j<strPlayer.length;j++)
					decorData[2][j].setState(decorData[2][j].getState()+1);
			}
			else if (decorData[5] == -7) {
				var oFireball = lMap.decor.fireball[this.linkedSprite.start+i];
				oFireball[0] = decorData[0];
				oFireball[1] = decorData[1];
				for (var j=0;j<strPlayer.length;j++) {
					oFireball[2][j].img.style.display = "block";
					oFireball[2][j].setState(0);
				}
				oFireball[3] = 10;
				oFireball[4] = decorData[4];
				oFireball[5] = 0;
				oFireball[6] = 35;
			}
			else if (decorData[5] == -9) {
				for (var j=0;j<strPlayer.length;j++)
				decorData[2][j].setState((decorData[2][j].getState()+1)%4);
				decorData[5] = Math.round(60 + 10*Math.sin(decorData[7]));
			}
		}
	},
	fireball:{
		spin: 42,
		unbreaking:true,
		movable:true,
		transparent:true,
		hitboxH:6,
		init:function(decorData,i) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 4;
				decorData[2][j].img.style.display = "none";
			}
		},
		move:function(decorData) {
			if (decorData[6] >= 0) {
				var speed = 7;
				decorData[0] += speed*Math.cos(decorData[4]);
				decorData[1] += speed*Math.sin(decorData[4]);
				decorData[3] += decorData[5];
				if (decorData[3] < 0) {
					decorData[3] = 0;
					decorData[5] = 5;
				}
				decorData[5] -= 3;
				decorData[6]--;
				if (decorData[6] < 0) {
					decorData[0] = -10000;
					decorData[1] = -10000;
					for (var j=0;j<strPlayer.length;j++)
						decorData[2][j].img.style.display = "none";
				}
				else if ((decorData[6]%2) == 0) {
					for (var j=0;j<strPlayer.length;j++)
						decorData[2][j].setState((decorData[2][j].getState()+3)%4);
				}
			}
		}
	},
	piranhaplant: {
		spin: 20,
		preinit:function(decorsData) {
			this.init_ = decorBehaviors.plante.init.bind(this);
			this.move = decorBehaviors.plante.move.bind(this);
		},
		init:function(decorData,i,iG) {
			this.init_(decorData,i,iG);
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 2;
				decorData[2][j].w = 32;
				decorData[2][j].h = 48;
				decorData[2][j].z = 0.1;
			}
		}
	},
	firebar:{
		spin:42,
		transparent:true,
		unbreaking:true,
		movable:true,
		init:function(decorData,i,iG) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].w = 32;
				decorData[2][j].h = 192;
				decorData[2][j].z = 0.035;
			}
			if (decorData[4] == undefined)
				decorData[4] = [[decorData[0],decorData[1],0,40],[decorData[0],decorData[1],20,40]];
			if (decorData[5] == undefined)
				decorData[5] = Math.round(10000*Math.abs(Math.sin(iG+3)))%decorData[4].length;
			if (decorData[6] == undefined)
				decorData[6] = 2*Math.round(10000*Math.abs(Math.sin(iG+2))%1)-1;
			if (decorData[7] == undefined)
				decorData[7] = Math.round(10000*Math.abs(Math.sin(iG+1)))%40;
		},
		shouldCollide: function(decorData) {
			return decorData[3] <= 2; // 20 is max, but we want to disable hitbox before it finishes raising
		},
		move: function(decorData,i) {
			if (decorData[7])
				decorData[7]--;
			else {
				var target = decorData[4][decorData[5]];
				var diffX = target[0]-decorData[0], diffY = target[1]-decorData[1], diffZ = target[2]-decorData[3];
				var speedL = 22/25, speedZ = (diffZ > 0) ? 4:8;
				var diffL = Math.hypot(diffX,diffY);
				var arrived = true;
				if (speedL < diffL) {
					decorData[0] += diffX*speedL/diffL;
					decorData[1] += diffY*speedL/diffL;
					arrived = false;
				}
				else {
					decorData[0] = target[0];
					decorData[1] = target[1];
				}
				var lastZ = decorData[3];
				if (speedZ < Math.abs(diffZ)) {
					decorData[3] += Math.sign(diffZ)*speedZ;
					arrived = false;
				}
				else
					decorData[3] = target[2];
				if (lastZ != decorData[3]) {
					var oScale = Math.max(0,1-decorData[3]/20);
					for (var j=0;j<strPlayer.length;j++) {
						var oImg = decorData[2][j].img;
						oImg.style.transform = oImg.style.WebkitTransform = oImg.style.MozTransform = "scale("+ oScale +")";
					}
				}
				if (arrived) {
					decorData[7] = target[3];
					decorData[5] += decorData[6];
					if (decorData[5] < 0) {
						decorData[5] += 2;
						decorData[6] = 1;
					}
					else if (decorData[5] >= decorData[4].length) {
						decorData[5] -= 2;
						decorData[6] = -1;
					}
				}
			}
		}
	},
	fire3star:{
		unbreaking:true,
		transparent:true,
		hidden:true,
		preinit:function(decorsData) {
			var lMap = this.ctx.lMap;
			if (!lMap.decor.fireballs)
				lMap.decor.fireballs = new Array();
			this.linkedSprite = {
				type: "fireballs",
				start: lMap.decor.fireballs.length
			};
			for (var i=0;i<decorsData.length;i++) {
				var decorData = decorsData[i];
				if (decorData[3] == undefined)
					decorData[3] = 18;
				if (decorData[4] == undefined) {
					var decorParams = getDecorParams(this,i);
					decorData[4] = Math.PI/2+decorParams.dir;
					if (isNaN(decorData[4])) decorData[4] = ((10000*Math.sin(i+2))%Math.PI);
					decorData[5] = 0.1;
				}
				else {
					if (decorData[5] == undefined)
						decorData[5] = (i%2 ? 1:-1)*0.1;
				}
				if (decorData[6] == undefined)
					decorData[6] = (10000*Math.sin(i+1))%Math.PI;
				var fireGroups = [];
				for (var j=0;j<3;j++) {
					var fireGroup = [];
					for (var k=0;k<2;k++) {
						var fireBall = [decorData[0],decorData[1],undefined,decorData[3]];
						lMap.decor.fireballs.push(fireBall);
						fireGroup.push(fireBall);
					}
					fireGroups.push(fireGroup);
				}
				var fireBall = [decorData[0],decorData[1],undefined,correctZInv(decorData[3])];
				lMap.decor.fireballs.push(fireBall);
				fireGroups.push([fireBall]);
				decorData[7] = fireGroups;
			}
			this.linkedSprite.end = lMap.decor.fireballs.length;
		},
		init: function(decorData,i,iG) {
			this.move(decorData,i,iG);
		},
		initcustom:function(lMap) {
			initCustomDecorSprites(this, lMap);
		},
		move: function(decorData,i) {
			var x = decorData[0], y = decorData[1], z = decorData[3], phi = decorData[4], omega = decorData[5], theta = decorData[6];
			var cosPhi = Math.cos(phi), sinPhi = Math.sin(phi);
			var fireGroups = decorData[7];
			for (var j=0;j<3;j++) {
				var jTheta = theta + j*2*Math.PI/3;
				var cosTheta = Math.cos(jTheta), sinTheta = Math.sin(jTheta);
				var fireGroup = fireGroups[j];
				for (var k=0;k<2;k++) {
					var fireBall = fireGroup[k];
					var r = 7.5*(k+1);
					fireBall[0] = x + r*cosPhi*cosTheta;
					fireBall[1] = y - r*sinPhi*cosTheta;
					fireBall[3] = correctZInv(z + r*sinTheta);
				}
			}
			decorData[6] += omega;
			decorData[6] %= 2*Math.PI;
		}
	},
	firering:{
		unbreaking:true,
		transparent:true,
		hidden:true,
		preinit:function(decorsData) {
			var lMap = this.ctx.lMap;
			if (!lMap.decor.fireballs)
				lMap.decor.fireballs = new Array();
			this.linkedSprite = {
				type: "fireballs",
				start: lMap.decor.fireballs.length
			};
			for (var i=0;i<decorsData.length;i++) {
				var decorData = decorsData[i];
				if (decorData[3] == undefined)
					decorData[3] = 18;
				if (decorData[4] == undefined) {
					var decorParams = getDecorParams(this,i);
					decorData[4] = Math.PI/2+decorParams.dir;
					if (isNaN(decorData[4])) decorData[4] = ((10000*Math.sin(i+2))%Math.PI);
					decorData[5] = 0.1;
				}
				else {
					if (decorData[5] == undefined)
						decorData[5] = (i%2 ? 1:-1)*0.1;
				}
				if (decorData[6] == undefined)
					decorData[6] = (10000*Math.sin(i+1))%Math.PI;
				var fireGroup = [];
				for (var j=0;j<5;j++) {
					var fireBall = [decorData[0],decorData[1],undefined,decorData[3]];
					lMap.decor.fireballs.push(fireBall);
					fireGroup.push(fireBall);
				}
				decorData[7] = fireGroup;
			}
			this.linkedSprite.end = lMap.decor.fireballs.length;
		},
		init: function(decorData,i,iG) {
			this.move(decorData,i,iG);
		},
		initcustom:function(lMap) {
			initCustomDecorSprites(this, lMap);
		},
		move: function(decorData,i) {
			var x = decorData[0], y = decorData[1], z = decorData[3], phi = decorData[4], omega = decorData[5], theta = decorData[6];
			var r = 15;
			var cosPhi = Math.cos(phi), sinPhi = Math.sin(phi);
			var fireGroup = decorData[7];
			for (var j=0;j<fireGroup.length;j++) {
				var jTheta = theta + j*2*Math.PI/5;
				var cosTheta = Math.cos(jTheta), sinTheta = Math.sin(jTheta);
				var fireBall = fireGroup[j];
				fireBall[0] = x + r*cosPhi*cosTheta;
				fireBall[1] = y - r*sinPhi*cosTheta;
				fireBall[3] = correctZInv(z + r*sinTheta);
			}
			decorData[6] += omega;
			decorData[6] %= 2*Math.PI;
		}
	},
	fireballs:{
		unbreaking:true,
		transparent:true,
		spin:42,
		movable:true,
		hitboxH:6,
		init: function(decorData,i) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 24;
				decorData[2][j].h = decorData[2][j].w;
			}
		}
	},
	billball:{
		hitbox:10,
		unbreaking:true,
		transparent:true,
		spin:42,
		movable:true,
		rotatable:true,
		dodgable:true,
		preinit:function(decorsData) {
			var lMap = this.ctx.lMap;
			for (var i=0;i<decorsData.length;i++) {
				var iExtra = getDecorParams(this,i);
				var decorData = decorsData[i];
				if (decorData[3] == undefined)
					decorData[3] = 3;
				if (decorData[4] == undefined) {
					decorData[4] = 90+iExtra.dir*180/Math.PI;
					if (isNaN(decorData[4]))
						decorData[4] = 180;
				}
			}
			for (var i=1;i<4;i++) {
				var decorsData2 = lMap.decor["billball"+i];
				if (decorsData2) {
					for (var j=0;j<decorsData2.length;j++) {
						var decorData = decorsData2[j];
						decorsData.push([decorData[0],decorData[1],null,null,180-90*i]);
					}
					decorsData2.length = 0;
				}
			}
			var extraParams = getDecorExtra(this,true);
			var nbPos = 0;
			if (extraParams.nb) {
				nbPos = decorsData.length;
				for (var i=nbPos;i<extraParams.nb;i++)
					decorsData.push(decorsData[i%nbPos].slice(0));
			}
			else
				nbPos = Math.round(decorsData.length*4/5);
			for (var i=0;i<decorsData.length;i++) {
				var iExtra = getDecorParams(this,i);
				var decorData = decorsData[i];
				decorData[6] = [decorData[0],decorData[1],decorData[3],decorData[4],iExtra.length||460];
			}
			this.initPos = [];
			for (var i=0;i<nbPos;i++) {
				var iPos = decorsData[i][6].slice();
				iPos.push(0);
				this.initPos.push(iPos);
			}
		},
		init:function(decorData,i) {
			this.easeInOut = decorBehaviors.truck.easeInOut;
			if (decorData[5] == undefined)
				decorData[5] = 1+i*20;
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].w = 80;
				decorData[2][j].h = 80;
				if (decorData[5]) {
					decorData[0] = -10;
					decorData[1] = -10;
					decorData[2][j].img.style.display = "none";
				}
			}
		},
		move:function(decorData,i) {
			if (!i) {
				for (var j=0;j<this.initPos.length;j++) {
					var jPos = this.initPos[j];
					if (jPos[jPos.length-1])
						jPos[jPos.length-1]--;
				}
			}
			if (decorData[5] > 0) {
				decorData[5]--;
				if (decorData[5] <= 0) {
					decorData[5] = 0;
					decorData[0] = decorData[6][0];
					decorData[1] = decorData[6][1];
					for (var j=0;j<strPlayer.length;j++)
						decorData[2][j].img.style.display = "block";
				}
			}
			else if (decorData[5] < 0) {
				var minState = -10;
				var opacity;
				if (decorData[5] <= minState) {
					opacity = 1;
					decorData[5] = 0;
					var randPos;
					for (var j=0;j<100;j++) {
						if (oPlayers[0].cpu)
							randPos = Math.floor(Math.random()*this.initPos.length);
						else
							randPos = Math.round((10000*Math.abs(Math.sin(timer+j))))%this.initPos.length;
						var jPos = this.initPos[randPos];
						if (!jPos[jPos.length-1])
							break;
					}
					var nPos = this.initPos[randPos];
					nPos[nPos.length-1] = 20;
					for (var j=0;j<5;j++)
						decorData[6][j] = this.initPos[randPos][j];
					decorData[0] = decorData[6][0];
					decorData[1] = decorData[6][1];
					decorData[3] = decorData[6][2];
					decorData[4] = decorData[6][3];
				}
				else {
					opacity = 1-decorData[5]/minState;
					decorData[3] = decorData[6][2]*Math.sqrt(opacity);
					decorData[5]--;
				}
				for (var j=0;j<oPlayers.length;j++)
					decorData[2][j].img.style.opacity = opacity;
			}
			else {
				var bSpeed = 5, bDir = (180-decorData[4])*Math.PI/180, bDist = decorData[6][4];
				decorData[0] += bSpeed*Math.cos(bDir);
				decorData[1] += bSpeed*Math.sin(bDir);
				if (((decorData[0]-decorData[6][0])*(decorData[0]-decorData[6][0]) + (decorData[1]-decorData[6][1])*(decorData[1]-decorData[6][1])) > bDist*bDist)
					decorData[5] = -1;
			}
			for (var j=0;j<oPlayers.length;j++) {
				var fAngle = nearestAngleMirrored(getApparentRotation(getPlayerAtScreen(j))+90-decorData[4], 180,360);
				var x = (fAngle%180)/180;
				x = this.easeInOut(x);
				fAngle = 180*Math.floor(fAngle/180) + 180*x;
				var iAngleStep = Math.round(fAngle*11 / 180) % 22;
				if (iAngleStep > 21) iAngleStep -= 22;
				decorData[2][j].setState(iAngleStep);
			}
		},
		shouldCollide: function(decorData) {
			return decorData[5] >= 0;
		}
	},
	tortitaupe:{
		spin: 20,
		preinit:function(decorsData) {
			this.init_ = decorBehaviors.taupe.init.bind(this);
			this.move = decorBehaviors.taupe.move.bind(this);
			this.shouldCollide = decorBehaviors.taupe.shouldCollide.bind(this);
		},
		init:function(decorData,i,iG) {
			this.init_(decorData,i,iG);
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 24;
				decorData[2][j].h = 36;
			}
		}
	},
	topitaupe:{
		spin: 20,
		preinit:function(decorsData) {
			this.init = decorBehaviors.taupe.init.bind(this);
			this.move = decorBehaviors.taupe.move.bind(this);
			this.shouldCollide = decorBehaviors.taupe.shouldCollide.bind(this);
		}
	},
	coconut:{
		hidable:true,
		hitbox:4,
		unbreaking:true,
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 100;
				decorData[2][j].h = 100;
				decorData[2][j].z = 0.36;
			}
		}
	},
	palm:{
		hidable:true,
		hitbox:4,
		unbreaking:true,
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 100;
				decorData[2][j].h = 100;
				decorData[2][j].z = 0.38;
			}
		}
	},
	mountaintree:{
		hidable:true,
		hitbox:4,
		unbreaking:true,
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].h = 112;
				decorData[2][j].w = decorData[2][j].h*64/126;
				decorData[2][j].z = 0.15;
			}
		}
	},
	mariotree:{
		hidable:true,
		hitbox:3,
		unbreaking:true,
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].h = 104;
				decorData[2][j].w = decorData[2][j].h/2;
				decorData[2][j].z = 0.12;
			}
		}
	},
	fir:{
		hidable:true,
		hitbox:4,
		unbreaking:true,
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].h = 112;
				decorData[2][j].w = decorData[2][j].h;
				decorData[2][j].z = 0.38;
			}
		}
	},
	movingtree:{
		hitbox:11.5,
		movable:true,
		unbreaking:true,
		init:function(decorData,i,iG) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 85;
				decorData[2][j].h = decorData[2][j].w*139/115;
				decorData[2][j].z = 0.12;
				decorData[3] = 0;
				if (!decorData[4]) {
					var sg = (iG%2) ? 1:-1;
					decorData[4] = [
						[decorData[0]+25*sg,decorData[1]],
						[decorData[0],decorData[1]-25*sg],
						[decorData[0]-25*sg,decorData[1]],
						[decorData[0],decorData[1]+25*sg]
					];
				}
				if (decorData[5] == undefined)
					decorData[5] = iG%decorData[4].length;
				if (decorData[6] == undefined)
					decorData[6] = 0;
			}
		},
		move:function(decorData) {
			if (decorData[6])
				decorData[6]--;
			else {
				var aim = decorData[4][decorData[5]];
				var diffX = aim[0]-decorData[0], diffY = aim[1]-decorData[1];
				if (diffX*diffX+diffY*diffY < 1) {
					decorData[5] = (decorData[5]+1)%decorData[4].length;
					decorData[6] = 10;
				}
				else {
					var diffL = Math.hypot(diffX,diffY);
					decorData[0] += diffX*1.1/diffL;
					decorData[1] += diffY*1.1/diffL;
				}
			}
		}
	},
	sinistertree:{
		hidable:true,
		hitbox:9,
		unbreaking:true,
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 117;
				decorData[2][j].h = 126;
				decorData[2][j].z = 0.37;
			}
		}
	},
	pokey:{
		spin: 42,
		movable:true,
		dodgable:true,
		init:function(decorData,i,iG) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 5;
				decorData[2][j].h = 82;
				decorData[2][j].w = decorData[2][j].h*23/45;
				decorData[2][j].z = 0.1;
			}
			decorData[3] = 0;
			if (decorData[4] == undefined)
				decorData[4] = [15,15];
			if (decorData[4].length == 2)
				decorData[4].unshift(decorData[0],decorData[1]);
			if (decorData[5] == undefined)
				decorData[5] = [(10000*Math.sin(iG+1))%Math.PI,Math.sign(Math.sin(1+100*iG))*0.025];
			if (decorData[6] == undefined)
				decorData[6] = Math.floor(10000*Math.pow(Math.sin(iG+1),2))%16;
			this.repos(decorData);
		},
		repos:function(decorData) {
			var angle = decorData[5][0];
			var newPos = decorData[4];
			decorData[0] = newPos[0] + newPos[2]*Math.cos(angle);
			decorData[1] = newPos[1] + newPos[3]*Math.sin(angle);
		},
		move:function(decorData) {
			decorData[5][0] = (decorData[5][0]+decorData[5][1])%(2*Math.PI);
			decorData[6]++;
			var statePeriod = 2;
			if (decorData[6]%statePeriod == 0) {
				var flag = decorData[6]/statePeriod;
				var flagStates = [0,1,2,1,0,3,4,3];
				if (flag >= flagStates.length) {
					flag = 0;
					decorData[6] = 0;
				}
				for (var i=0;i<strPlayer.length;i++)
					decorData[2][i].setState(flagStates[flag]);
			}
			this.repos(decorData);
		}
	},
	falltree:{
		hidable:true,
		hitbox:5,
		unbreaking:true,
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 72;
				decorData[2][j].h = decorData[2][j].w*150/100;
				decorData[2][j].z = 0.24;
			}
		}
	},
	peachtree:{
		hidable:true,
		hitbox:5,
		unbreaking:true,
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 27;
				decorData[2][j].h = decorData[2][j].w*4;
				decorData[2][j].z = 0.01;
			}
		}
	},
	box:{
		breaking:true,
		bonus:true
	},
	snowman:{
		breaking:true,
		spin: 42
	},
	snowball:{
		hitbox:7,
		spin: 42,
		unbreaking:true,
		movable:true,
		defaultspeed: 3.5,
		boostspeed: 8,
		jumpspeed: function(pJump) {
			return 4+1*pJump;
		},
		jumpheight: 32,
		boostspeed:8,
		spritesize: 56,
		ondie: function(x) {
			if (x > -100)
				return "wait";
			return "respawn";
		},
		preinit:function(decorsData) {
			if (decorsData.length && (decorsData[0][4] == undefined)) {
				this.init = decorBehaviors.cannonball.init.bind(this);
				this.move_ = decorBehaviors.cannonball.move.bind(this);
				this.move = function(decorData,i,iG) {
					for (var j=0;j<oPlayers.length;j++)
						decorData[2][j].setState((decorData[2][j].getState()+1)%3);
					this.move_(decorData,i,iG);
				}
				this.setdir = decorBehaviors.cannonball.setdir.bind(this);
				this.autojump = decorBehaviors.cannonball.autojump.bind(this);
				this.shouldCollide = decorBehaviors.cannonball.shouldCollide.bind(this);
			}
		},
		init:function(decorData) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 3;
				decorData[2][j].w = 56;
				decorData[2][j].h = 56;
				decorData[2][j].z = 0.28;
			}
			decorData[3] = 0;
			decorData[4].unshift([decorData[0],decorData[1]]);
			decorData[5] = [1,0];
		},
		move:function(decorData) {
			var dSpeed0 = 3.5, dSpeed = dSpeed0;
			for (var i=0;i<oPlayers.length;i++)
				decorData[2][i].setState((decorData[2][i].getState()+1)%3);
			while (dSpeed > 0) {
				var aipoint = decorData[5][0];
				if (aipoint < decorData[4].length) {
					var target = decorData[4][decorData[5][0]];
					if (target[2] && (dSpeed == dSpeed0))
						dSpeed = target[2];
					var targetX = target[0], targetY = target[1];
					var diffX = targetX-decorData[0], diffY = targetY-decorData[1];
					var diffL = Math.hypot(diffX,diffY);
					decorData[3] = 0;
					if (diffL < dSpeed) {
						decorData[0] = targetX;
						decorData[1] = targetY;
						decorData[5][0]++;
						dSpeed -= diffL;
					}
					else {
						decorData[0] += diffX*dSpeed/diffL;
						decorData[1] += diffY*dSpeed/diffL;
						dSpeed = 0;
						if (target[3]) {
							var lastTarget = decorData[4][decorData[5][0]-1];
							var diffR = (1-diffL/Math.hypot(targetX-lastTarget[0],targetY-lastTarget[1]))/target[3][1];
							if (diffR < 1)
								decorData[3] = 4*target[3][0]*diffR*(1-diffR);
						}
					}
				}
				else {
					dSpeed = 0;
					decorData[5][1]++;
					if (decorData[5][1] < 10) {
						for (var j=0;j<oPlayers.length;j++)
							decorData[2][j].img.style.opacity = 1-decorData[5][1]/10;
					}
					else if (decorData[5][1] == 10) {
						decorData[3] = 10;
						decorData[0] = -100;
						decorData[1] = -100;
						for (var j=0;j<oPlayers.length;j++) {
							decorData[2][j].img.style.opacity = "";
							decorData[2][j].img.style.display = "none";
						}
					}
					else if (decorData[5][1] >= 104) {
						decorData[5][0] = 1;
						decorData[5][1] = 0;
						decorData[0] = decorData[4][0][0];
						decorData[1] = decorData[4][0][1];
						for (var j=0;j<oPlayers.length;j++)
							decorData[2][j].img.style.display = "block";
						decorData[3] = 0;
					}
				}
			}
		},
		shouldCollide: function(decorData) {
			return (decorData[5][1] === 0);
		}
	},
	cannonball:{
		hitbox:8,
		spin: 42,
		unbreaking:true,
		movable:true,
		defaultspeed: 5,
		jumpspeed: function(pJump) {
			return 6+1.5*pJump;
		},
		jumpheight: 48,
		boostspeed:11,
		spritesize: 60,
		ondie: function() {
			return "suppr";
		},
		setdir:function(decorData,ux,uy,pos) {
			var lMap = this.ctx.lMap;
			pos = pos||decorData;
			var r = lMap.w + lMap.h;
			decorData[4][0][0] = pos[0] + r*ux;
			decorData[4][0][1] = pos[1] + r*uy;
			decorData[4][1][0] = pos[0] - r*ux;
			decorData[4][1][1] = pos[1] - r*uy;
		},
		autojump:function(decorData,nMoveX,nMoveY,nSpeed) {
			if (decorData[6][4] && nSpeed < this.boostspeed) {
				nMoveX *= this.boostspeed/nSpeed;
				nMoveY *= this.boostspeed/nSpeed;
				nSpeed = this.boostspeed;
			}
			var nMove = Math.hypot(nMoveX,nMoveY);
			decorData[4][2] = [decorData[0]+nMoveX,decorData[1]+nMoveY];
			decorData[5]["2"] = {jump:1,loop:[0]};
			decorData[6][0] = 2;
			decorData[6][2] = nSpeed;
			decorData[6][3] = nMove;
			this.setdir(decorData,nMoveX/nMove,nMoveY/nMove,decorData[4][2]);
		},
		init:function(decorData,i,iG) {
			for (var j=0;j<strPlayer.length;j++) {
				if (!decorData[2][j].nbSprites) {
					decorData[2][j].nbSprites = 1;
					decorData[2][j].w = this.spritesize;
					decorData[2][j].h = this.spritesize;
					decorData[2][j].z = 0.33;
				}
			}
			decorData[3] = 0;
			if (!decorData[4]) {
				decorData[4] = [[],[]];
				var decorParams = getDecorParams(this,i);
				var th = decorParams.dir;
				if (isNaN(th)) th = ((10000*Math.sin(iG+2))%Math.PI);
				this.setdir(decorData,Math.sin(th),Math.cos(th));
				if (!decorData[5])
					decorData[5] = {0:{autoDir:true,pos0:[decorData[0],decorData[1]]},1:{autoDir:true,loop:[0]}};
			}
			if (!decorData[5])
				decorData[5] = {};
			decorData[6] = [0,0,5];
		},
		move:function(decorData,i,iG) {
			var lMap = this.ctx.lMap;
			var dSpeed = decorData[6][2];
			if (decorData[6][4]) {
				dSpeed = Math.max(this.boostspeed,dSpeed);
				decorData[6][4]--;
			}
			while (dSpeed > 0) {
				var target = decorData[4][decorData[6][0]];
				var targetX = target[0], targetY = target[1];
				var posX = decorData[0], posY = decorData[1];
				var diffX = targetX-posX, diffY = targetY-posY;
				var diffL = Math.hypot(diffX,diffY);
				var customBehaviour = decorData[5][decorData[6][0]];
				if (diffL < dSpeed) {
					decorData[0] = targetX;
					decorData[1] = targetY;
					if (customBehaviour && customBehaviour.loop) {
						var nextTarget = customBehaviour.loop[0];
						if (decorData[6][1]) {
							decorData[6][1]--;
							if (!decorData[6][1])
								nextTarget = decorData[6][0]+1;
						}
						else if (customBehaviour.loop[1])
							decorData[6][1] = customBehaviour.loop[1];
						decorData[6][0] = nextTarget;
					}
					else
						decorData[6][0]++;
					if (customBehaviour && customBehaviour.speed)
						decorData[6][2] = customBehaviour.speed;
					else
						decorData[6][2] = this.defaultspeed;
					if (customBehaviour && customBehaviour.jump) {
						var nextTarget = decorData[4][decorData[6][0]];
						decorData[6][3] = Math.hypot(nextTarget[0]-targetX,nextTarget[1]-targetY);
					}
					else
						decorData[6][3] = 0;
					decorData[3] = 0;
					dSpeed -= diffL;
				}
				else {
					var fMoveX = diffX*dSpeed/diffL, fMoveY = diffY*dSpeed/diffL;
					if (customBehaviour) {
						if (!isNaN(customBehaviour.flipper)) {
							var flipper = lMap.flippers[customBehaviour.flipper];
							if (!flipper[3][0])
								flipper[3][1] = Math.max(0,Math.floor(diffL/dSpeed)-2);
						}
						if (customBehaviour.autoDir) {
							if (decorData[6][1] < 0) {
								var nOpacity = Math.max(0,1+decorData[6][1]/10);
								for (var j=0;j<oPlayers.length;j++)
									decorData[2][j].img.style.opacity = nOpacity;
								if (nOpacity)
									decorData[6][1]--;
								else {
									switch (this.ondie(decorData[6][1])) {
									case "wait":
										decorData[0] = lMap.w*3;
										decorData[1] = lMap.h*3;
										decorData[6][1]--;
										break;
									case "suppr":
										lMap.decor[this.type][i][2][0].suppr();
										lMap.decor[this.type].splice(i,1);
										break;
									case "respawn":
										for (var j=0;j<oPlayers.length;j++)
											decorData[2][j].img.style.opacity = "";
										decorData[0] = decorData[5][0].pos0[0];
										decorData[1] = decorData[5][0].pos0[1];
										decorData[4] = null;
										decorData[5] = null;
										this.init(decorData,i,iG);
									}
								}
								fMoveX = 0;
								fMoveY = 0;
							}
							else {
								var cannon = inCannon(decorData[0],decorData[1], decorData[0]+fMoveX,decorData[1]+fMoveY);
								if (cannon) {
									var nSpeed = 17;
									this.autojump(decorData,cannon[0],cannon[1],nSpeed);
								}
								if (!customBehaviour.jump) {
									decorData[3] = 0;
									decorData[6][3] = 0;
								}
								if (!decorData[3]) {
									var cannons = lMap.decor[this.type];
									lMap.decor[this.type] = [];
									var pJump = sauts(decorData[0],decorData[1], fMoveX,fMoveY);
									var pRail;
									var pAsset;
									collisionFloor = null;
									collisionItem = null;
									collisionLap = lMaps.indexOf(lMap);
									if (pJump) {
										var nSpeed = this.jumpspeed(pJump), nMove = 32*pJump;
										var nMoveX = diffX*nMove/diffL, nMoveY = diffY*nMove/diffL;
										this.autojump(decorData,nMoveX,nMoveY,nSpeed);
									}
									else if (pRail = inRail(decorData[0],decorData[1],Infinity, decorData[0]+fMoveX,decorData[1]+fMoveY,0)) {
										var offset = 2;
										var rLines = pRail.lines;
										var firstLine = pRail.line;
										if (pRail.dir < 0) {
											rLines = rLines.slice().reverse();
											firstLine = 9;
										}
										var aLines = decorData[4].slice(0,offset).concat(rLines.slice(firstLine));
										decorData[4] = aLines;
										decorData[6][0] = offset;
										aLines[offset] = [decorData[0]+fMoveX,decorData[1]+fMoveY];
										for (var i=offset;i<aLines.length;i++)
											decorData[5][i] = { speed: railGlobalConfig.baseSpeed };
										decorData[5][aLines.length-1].loop = [0];
										decorData[5][aLines.length-1].speed = decorData[6][2];
										if (rLines.length > 1) {
											var lastPoint = rLines[rLines.length-1];
											var prevPoint = rLines[rLines.length-2];
											var uL = lastPoint[0]-prevPoint[0], vL = lastPoint[1]-prevPoint[1];
											var L = Math.hypot(uL,vL);
											if (L) {
												uL /= L;
												vL /= L;
												this.setdir(decorData,uL,vL);
												lastPoint = decorData[4][aLines.length-1];
												decorData[4][aLines.length-1] = [
													lastPoint[0] + uL*railGlobalConfig.baseSpeed,
													lastPoint[1] + vL*railGlobalConfig.baseSpeed
												];
											}
										}
									}
									else if (!canMoveTo(decorData[0],decorData[1],0, fMoveX,fMoveY)) {
										var horizontality = getHorizontality(decorData[0],decorData[1],collisionFloor?collisionFloor.z:0, fMoveX,fMoveY);
										var u = Math.hypot(horizontality[0],horizontality[1]);
										var ux = horizontality[0]/u, uy = horizontality[1]/u;
										var m_u = fMoveX*ux + fMoveY*uy;
										var nMoveX = 2*m_u*ux-fMoveX, nMoveY = 2*m_u*uy-fMoveY;
										var nMoveL = Math.hypot(nMoveX,nMoveY);
										this.setdir(decorData,nMoveX/nMoveL,nMoveY/nMoveL);
										fMoveX = 0;
										fMoveY = 0;
									}
									else if (pAsset = touche_asset(decorData[0],decorData[1],decorData[3], decorData[0]+fMoveX,decorData[1]+fMoveY)) {
										switch (pAsset[0]) {
										case "bumpers":
											var ux = fMoveX, uy = fMoveY;
											var bumper = pAsset[1];
											var nPosX = decorData[0]+ux, nPosY = decorData[1]+uy;
											var cx = bumper[1][0], cy = bumper[1][1];
											var rx = (decorData[0]-cx), ry = (decorData[1]-cy);
											var rr = Math.hypot(rx,ry);
											var nx = rx/rr, ny = ry/rr;
											var un = ux*nx + uy*ny;
											var ax = nPosX-un*nx, ay = nPosY-un*ny;
											ux = decorData[0]+2*(ax-decorData[0])-nPosX;
											uy = decorData[1]+2*(ay-decorData[1])-nPosY;
											var uu = Math.hypot(ux,uy);
											this.setdir(decorData,ux/uu,uy/uu);
											fMoveX = 0;
											fMoveY = 0;
											break;
										case "flippers":
											var ux = fMoveX, uy = fMoveY;
											var bumper = pAsset[1];
											var nPosX = decorData[0]+ux, nPosY = decorData[1]+uy;
											var theta0 = bumper[2][2], omega = bumper[2][3];
											var cX = bumper[1][0], cY = bumper[1][1];
											var oX = decorData[0]-cX, oY = decorData[1]-cY;
											var r0 = Math.hypot(oX,oY);
											var theta = Math.atan2(oY,oX) || 0;
											var dr = r0*omega;
											var drX = -dr*Math.sin(theta), drY = dr*Math.cos(theta);
											ux -= drX; uy -= drY;

											var wx = Math.cos(theta0), wy = Math.sin(theta0);
											var uw = ux*wx + uy*wy;
											var vx = -ux + 2*uw*wx, vy = -uy + 2*uw*wy;
											ux = vx + drX;
											uy = vy + drY;
											var uu = Math.hypot(ux,uy);
											this.setdir(decorData,ux/uu,uy/uu);
											fMoveX = ux;
											fMoveY = uy;
										}
									}
									else if (tombe(decorData[0]+fMoveX,decorData[1]+fMoveY))
										decorData[6][1] = -1;
									else if (accelere(decorData[0],decorData[1], fMoveX,fMoveY))
										decorData[6][4] = 20;
									lMap.decor[this.type] = cannons;
								}
							}
						}
					}
					decorData[0] += fMoveX;
					decorData[1] += fMoveY;
					if (decorData[6][3]) {
						var l = (diffL-dSpeed)/decorData[6][3];
						l = Math.max(Math.min(l,1),0);
						decorData[3] = this.jumpheight*l*(1-l);
					}
					dSpeed = 0;
				}
			}
		},
		shouldCollide: function(decorData) {
			return (decorData[6][1] >= 0);
		}
	},
	truck:{
		hitbox:8,
		spin: 42,
		unbreaking:true,
		movable:true,
		rotatable:true,
		dodgable:true,
		heading:function(decorData) {
			return decorData[4];
		},
		preinit:function(decorsData) {
			for (var i=0;i<decorsData.length;i++) {
				var decorData = decorsData[i];
				if (decorData[5] == undefined) {
					var decorParams = getDecorParams(this,i);
					decorData[5] = decorParams.traject;
				}
				if (decorData[7] == undefined) {
					if (decorParams && decorParams.speed != undefined)
						decorData[7] = decorParams.speed;
					else
						decorData[7] = 1;
				}
			}
		},
		init:function(decorData) {
			var lMap = this.ctx.lMap;
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 22;
				decorData[2][j].w = 118;
				decorData[2][j].h = decorData[2][j].w*56/111;
				decorData[2][j].z = 0.72;
			}
			var extraParams = getDecorExtra(this,true);
			if (!extraParams.path)
				extraParams.path = lMap.aipoints.slice(0, lMap.airoutesmeta.cpu);
			if (decorData[6] == undefined) {
				var minDist = Infinity;
				var initialK = (decorData[5] != undefined);
				if (!initialK)
					decorData[5] = 0;
				decorData[6] = 0;
				for (var k=0;k<extraParams.path.length;k++) {
					if (initialK && (k != decorData[5]))
						continue;
					var aipoints = extraParams.path[k];
					for (var j=0;j<aipoints.length;j++) {
						var aipoint = aipoints[j];
						var dist = (aipoint[0]-decorData[0])*(aipoint[0]-decorData[0]) + (aipoint[1]-decorData[1])*(aipoint[1]-decorData[1]);
						if (dist < minDist) {
							minDist = dist;
							decorData[5] = k;
							decorData[6] = j;
						}
					}
				}
			}
			var aipoints = extraParams.path[decorData[5]];
			if (aipoints.length < 2) {
				if (!aipoints.length)
					aipoints = [[decorData[0],decorData[1]]];
				aipoints.push([aipoints[0][0]+0.001,aipoints[0][1]+0.001]);
				extraParams.path[decorData[5]] = aipoints;
			}
			var aipoint = aipoints[decorData[6]];
			var jInc = (decorData[6]+1)%aipoints.length;
			var nAipoint = aipoints[jInc];
			if ((aipoint[0]-decorData[0])*(nAipoint[0]-aipoint[0]) + (aipoint[1]-decorData[1])*(nAipoint[1]-aipoint[1]) < 0) {
				decorData[6] = jInc;
				aipoint = nAipoint;
			}
			var aimX = aipoint[0]-decorData[0]; aimY = aipoint[1]-decorData[1];
			decorData[4] = Math.atan2(aimX,aimY)*180/Math.PI;
		},
		move:function(decorData) {
			var lMap = this.ctx.lMap;
			var speed = decorData[7]*4;
			var x = decorData[0], y = decorData[1], aimX, aimY;
			var extraParams = getDecorExtra(this,true);
			if (!extraParams.path)
				extraParams.path = lMap.aipoints.slice(0, lMap.airoutesmeta.cpu);
			var aipoints = extraParams.path[decorData[5]];
			if (aipoints.length) {
				do {
					var aipoint = aipoints[decorData[6]];
					aimX = aipoint[0]-x; aimY = aipoint[1]-y;
					var dist = Math.hypot(aimX,aimY);
					if (dist < speed) {
						x += aimX;
						y += aimY;
						speed -= dist;
						if (++decorData[6] >= aipoints.length)
							decorData[6] = 0;
					}
					else {
						x += aimX*speed/dist;
						y += aimY*speed/dist;
						speed = 0;
					}
				} while (speed > 0);
				decorData[0] = x;
				decorData[1] = y;
				if (aimX || aimY) {
					var aimAngle = nearestAngle(Math.atan2(aimX,aimY)*180/Math.PI, decorData[4],360);
					var maxOmega = 8*decorData[7];
					if (decorData[4] < (aimAngle-maxOmega))
						decorData[4] += maxOmega;
					else if (decorData[4] > (aimAngle+maxOmega))
						decorData[4] -= maxOmega;
					else
						decorData[4] = aimAngle;
				}
			}
			for (var i=0;i<oPlayers.length;i++) {
				var fAngle = nearestAngleMirrored(getApparentRotation(getPlayerAtScreen(i))-decorData[4], 180,360);
				var x = (fAngle%180)/180;
				x = this.easeInOut(x);
				fAngle = 180*Math.floor(fAngle/180) + 180*x;
				var iAngleStep = Math.round(fAngle*11 / 180) % 22;
				if (iAngleStep > 21) iAngleStep -= 22;
				decorData[2][i].setState(iAngleStep);
			}
		},
		easeInOut:function(t) {
            t *= 2;
            if (t < 1)
                return t*t/2;
            return -((--t)*(t-2) - 1)/2;
		}
	},
	movingthwomp:{
		spin: 20,
		hitbox: 8,
		movable: true,
		init: function(decorData,i) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 3;
				decorData[2][j].w = 48;
				decorData[2][j].h = 64;
			}
			if (decorData[4] == undefined) {
				decorData[4] = [[decorData[0],decorData[1],0,20,20],[decorData[0],decorData[1],20,5,30],[decorData[0],decorData[1],20,30,5],[decorData[0],decorData[1],0,20,20]];
				var iExtra = getDecorParams(this,i);
				if (!isNaN(iExtra.dir)) {
					var dirX = iExtra.length*Math.sin(iExtra.dir);
					var dirY = iExtra.length*Math.cos(iExtra.dir);
					for (var i=2;i<4;i++) {
						decorData[4][i][0] += dirX;
						decorData[4][i][1] += dirY;
					}
				}
			}
			if (decorData[5] == undefined)
				decorData[5] = 0;
			if (decorData[6] == undefined)
				decorData[6] = 1;
			if (decorData[7] == undefined)
				decorData[7] = 0;
		},
		move: function(decorData,i) {
			if (decorData[7]) {
				decorData[7]--;
				if (!decorData[7]) {
					var target = decorData[4][decorData[5]];
					var newState;
					if (target[2] != decorData[3])
						newState = 1;
					if (newState != undefined) {
						for (var j=0;j<strPlayer.length;j++)
							decorData[2][j].setState(newState);
					}
				}
			}
			else {
				var target = decorData[4][decorData[5]];
				var diffX = target[0]-decorData[0], diffY = target[1]-decorData[1], diffZ = target[2]-decorData[3];
				var speedL = 2, speedZ = (diffZ > 0) ? 2:8;
				var diffL = Math.hypot(diffX,diffY);
				var arrived = true;
				if (speedL < diffL) {
					decorData[0] += diffX*speedL/diffL;
					decorData[1] += diffY*speedL/diffL;
					arrived = false;
				}
				else {
					decorData[0] = target[0];
					decorData[1] = target[1];
				}
				if (speedZ < Math.abs(diffZ)) {
					decorData[3] += Math.sign(diffZ)*speedZ;
					arrived = false;
				}
				else
					decorData[3] = target[2];
				if (arrived) {
					decorData[7] = target[(decorData[6]>0) ? 3:4];
					decorData[5] += decorData[6];
					if (decorData[5] < 0) {
						decorData[5] += 2;
						decorData[6] = 1;
					}
					else if (decorData[5] >= decorData[4].length) {
						decorData[5] -= 2;
						decorData[6] = -1;
					}
					var target = decorData[4][decorData[5]];
					var newState;
					if (diffZ) {
						if (decorData[3] > 0)
							newState = 0;
						else
							newState = 2;
					}
					else
						newState = 0;
					for (var j=0;j<strPlayer.length;j++)
						decorData[2][j].setState(newState);
				}
			}
		}
	},
	chomp:{
		hitbox:9,
		spin: 42,
		unbreaking:true,
		movable:true,
		init: function(decorData,i,iG) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 8;
				decorData[2][j].w = 92;
				decorData[2][j].h = decorData[2][j].w*60/70;
				decorData[2][j].z = 0.33;
			}
			if (decorData[3] == undefined)
				decorData[3] = (10000*Math.abs(Math.sin(iG+1)))%3;
			if (decorData[4] == undefined) {
				decorData[4] = [];
				var r = 40, n = 6;
				var th0 = (10000*Math.sin(iG+2))%Math.PI;
				var dth = 2*Math.PI/n * Math.sign(Math.sin(1+80*iG));
				for (var j=0;j<n;j++) {
					var th = th0 + j*dth;
					decorData[4].push([decorData[0]+r*Math.cos(th),decorData[1]+r*Math.sin(th)]);
				}
			}
			if (decorData[5] == undefined)
				decorData[5] = 0;
			if (decorData[6] == undefined)
				decorData[6] = (iG%2) ? 1:-1;
		},
		move:function(decorData,i) {
			decorData[3] += decorData[6];
			if (decorData[3] < 0) {
				decorData[3] = 0;
				decorData[6] = 1.5;
			}
			decorData[6] -= 0.5;
			var dSpeed = 2.5;
			while (dSpeed > 0) {
				var target = decorData[4][decorData[5]];
				var targetX = target[0], targetY = target[1];
				var diffX = targetX-decorData[0], diffY = targetY-decorData[1];
				var diffL = Math.hypot(diffX,diffY);
				if (diffL < dSpeed) {
					decorData[0] = targetX;
					decorData[1] = targetY;
					decorData[5]++;
					if (decorData[5] >= decorData[4].length)
						decorData[5] = 0;
					dSpeed -= diffL;
				}
				else {
					decorData[0] += diffX*dSpeed/diffL;
					decorData[1] += diffY*dSpeed/diffL;
					dSpeed = 0;
				}
			}
			var target = decorData[4][decorData[5]];
			var origin = decorData[4][(decorData[5]?decorData[5]:decorData[4].length)-1];
			var cAngle = Math.atan2(target[0]-origin[0],target[1]-origin[1])*180/Math.PI;
			if (!isNaN(cAngle)) {
				for (var j=0;j<oPlayers.length;j++) {
					var fAngle = nearestAngleMirrored(getApparentRotation(getPlayerAtScreen(j))-cAngle, 180,360);
					var iAngleStep = Math.round(fAngle*8/360)%8;
					decorData[2][j].setState(iAngleStep);
				}
			}
		},
		easeInOut:function(t) {
            t *= 2;
            if (t < 1)
                return t*t/2;
            return -((--t)*(t-2) - 1)/2;
		}
	},
	pendulum:{
		hitbox:8,
		spin: 42,
		unbreaking: true,
		movable: true,
		init: function(decorData,i,iG) {
			for (var j=0;j<strPlayer.length;j++) {
				decorData[2][j].nbSprites = 1;
				decorData[2][j].w = 60;
				decorData[2][j].h = decorData[2][j].w*3;
				decorData[2][j].z = 0.1;
				decorData[2][j].div.style.transformOrigin = decorData[2][j].div.style.WebkitTransformOrigin = decorData[2][j].div.style.MozTransformOrigin = "50% 83%";
			}
			decorData[5] = [decorData[0],decorData[1],0,-1];
			if (decorData[4] == undefined) {
				decorData[4] = ((10000*Math.sin(iG+1))%(Math.PI/3));
				var decorParams = getDecorParams(this,i);
				var th = decorParams.dir;
				if (isNaN(th)) {
					decorData[5][2] = 10000*Math.sin(iG+1)%Math.PI;
					decorData[5][3] = Math.sin(1200*(iG+1)+1)>0 ? 1:-1;
				}
				else {
					decorData[5][2] = th;
					decorData[5][3] = 1;
				}
			}
		},
		move: function(decorData) {
			var theta0 = Math.PI/3, theta = decorData[4], phi = decorData[5][2];
			var maxTheta = theta0*0.99;
			if (Math.abs(theta) > maxTheta) {
				theta = maxTheta*Math.sign(theta);
				decorData[5][3] = -decorData[5][3];
			}
			var dtheta = Math.sqrt(2*(Math.cos(theta)-Math.cos(theta0)));
			theta += dtheta/16*decorData[5][3];
			decorData[4] = theta;
			var r = 30, l = 6;
			decorData[0] = decorData[5][0] + r*Math.sin(theta)*Math.sin(phi);
			decorData[1] = decorData[5][1] + r*Math.sin(theta)*Math.cos(phi);
			var z = -l*(1-Math.cos(theta));
			for (var j=0;j<strPlayer.length;j++) {
				var pTheta = getApparentRotation(getPlayerAtScreen(j));
				var thetaApp = -theta/5*Math.sin(pTheta*Math.PI/180-phi);
				decorData[2][j].div.style.transform = decorData[2][j].div.style.WebkitTransform = decorData[2][j].div.style.MozTransform = "translateY("+z+"%) rotate("+Math.round(thetaApp*getMirrorFactor()*180/Math.PI)+"deg)";
			}
		}
	},
	fullcustom: {
		hidable:true,
		unbreaking:true,
		init: function(decorData,i,iG) {
			if (decorData[4] == undefined) {
				var decorParams = getDecorParams(this,i);
				var th = decorParams.dir;
				if (th === undefined)
					th = (10000*Math.sin(iG+2))%Math.PI;
				decorData[4] = th*180/Math.PI;
			}
			if (bSelectedMirror) {
				for (var i=0;i<oPlayers.length;i++)
					decorData[2][i].div.style.transform = decorData[2][i].div.style.WebkitTransform = decorData[2][i].div.style.MozTransform = "scaleX(-1)";
			}
			this.move(decorData);
		},
		move:function(decorData) {
			for (var i=0;i<oPlayers.length;i++) {
				var fAngle = nearestAngle(getApparentRotation(getPlayerAtScreen(i))-decorData[4], 180,360);
				var x = (fAngle%180)/180;
				fAngle = 180*Math.floor(fAngle/180) + 180*x;
				var iAngleStep = Math.round(fAngle*11 / 180) % 22;
				if (iAngleStep > 21) iAngleStep -= 22;
				decorData[2][i].setState(iAngleStep);
			}
		}
	}
};
var DEFAULT_DECOR_HITBOX = 5;
var DEFAULT_DECOR_HITBOX_H = 4;
for (var type in decorBehaviors) {
	decorBehaviors[type].type = type;
	decorBehaviors[type].ctx = {};
}
